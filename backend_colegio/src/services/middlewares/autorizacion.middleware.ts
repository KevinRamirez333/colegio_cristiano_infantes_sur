import { NextFunction, Request, Response } from 'express';
import { UsuarioServiceInterface } from '../interfaces/usuario.service.interface';
import { logger } from '../../logs/logger';
import { cacheSesion } from '../../common/cache/cacheSesion';

// Igual que en el frontend (permisos.service.ts): modulo/accion los escribe un
// administrador a mano al crear el permiso, así que la comparación se normaliza
// (minúsculas, sin espacios sobrantes) para no depender de que la mayúscula/minúscula
// coincida exactamente entre lo guardado en la BD y lo que pide cada ruta.
function normalizar(valor: string): string {
  return valor.trim().toLowerCase();
}

// Algunas rutas hacen una sola acción (p. ej. 'anular'), pero otras reutilizan el mismo
// endpoint para dos acciones opuestas según el estado actual o lo que llega en el body
// (p. ej. activar/desactivar). Por eso la acción puede resolverse dinámicamente a partir
// del request, igual que el frontend decide con un ternario cuál permiso revisar.
type AccionRequerida = string | ((req: Request) => string);

// Un permiso a exigir es un par [modulo, accion]. Ejemplo: ['adelantos', 'ver'].
type PermisoRequerido = [modulo: string, accion: AccionRequerida];

// Revisa si, entre los permisos efectivos del usuario, hay uno que haga match exacto
// (normalizado) con el módulo/acción pedidos.
function listaDePermisosIncluye(
  permisosEfectivos: { modulo: string; accion: string }[],
  modulo: string,
  accionRequerida: string,
): boolean {
  const moduloNormalizado = normalizar(modulo);
  const accionNormalizada = normalizar(accionRequerida);
  return permisosEfectivos.some(
    (permiso) =>
      normalizar(permiso.modulo) === moduloNormalizado && normalizar(permiso.accion) === accionNormalizada,
  );
}

// Esta función se puede llamar de dos formas distintas:
//
// 1) requierePermiso('empleados', 'ver')
//    Caso normal: un solo módulo y una sola acción.
//
// 2) requierePermiso(['adelantos', 'ver'], ['entrega-documentos', 'ver'])
//    Para rutas que comparten varias pantallas (p. ej. el selector de empleados que
//    usan adelantos, entrega-documentos y usuarios): basta con que el usuario tenga
//    CUALQUIERA de los permisos listados, no hace falta que tenga todos.
export function requierePermiso(...argumentos: any[]) {
  // Primero se arma, en todos los casos, la misma lista de permisos a revisar:
  // un arreglo de pares [modulo, accion]. Así el resto de la función no necesita
  // saber con cuál de las dos formas la llamaron.
  let permisosAceptados: PermisoRequerido[];

  if (Array.isArray(argumentos[0])) {
    // Forma 2: ya nos pasaron varios pares, p. ej. [['adelantos','ver'], ['entrega-documentos','ver']]
    permisosAceptados = argumentos;
  } else {
    // Forma 1: nos pasaron un solo módulo y una sola acción sueltos.
    const modulo = argumentos[0];
    const accion = argumentos[1];
    permisosAceptados = [[modulo, accion]];
  }

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const idUsuario = req.usuario?.id_usuario;
      if (!idUsuario) {
        res.status(401).send({ message: 'Token no proporcionado' });
        return;
      }

      // Los permisos efectivos (rol + excepciones) cuestan 4 consultas; se guardan unos
      // segundos (ver cacheSesion.ts) y se borran al cambiar roles, permisos o usuarios.
      let permisosEfectivos = cacheSesion.permisos(idUsuario);
      if (!permisosEfectivos) {
        const usuarioService = req.container.resolve('usuarioService') as UsuarioServiceInterface;
        permisosEfectivos = await usuarioService.obtenerPermisosEfectivos(idUsuario);
        cacheSesion.recordarPermisos(idUsuario, permisosEfectivos);
      }

      const tieneAlgunPermisoAceptado = permisosAceptados.some(([modulo, accion]) => {
        const accionRequerida = typeof accion === 'function' ? accion(req) : accion;
        return listaDePermisosIncluye(permisosEfectivos, modulo, accionRequerida);
      });

      if (!tieneAlgunPermisoAceptado) {
        res.status(403).send({ message: 'No tiene permisos para realizar esta acción' });
        return;
      }

      next();
    } catch {
      res.status(500).send({ message: 'Error al validar los permisos del usuario' });
    }
  };
}

// R-09: nadie puede cambiar su propio estado, rol, permisos especiales ni resetear su propia
// contraseña por las rutas de administración (el ":id" de la ruta es el del token). Así un
// usuario con permiso de "editar" no puede darse más privilegios a sí mismo. Para cambiar su
// propia contraseña existe PATCH /usuarios/password, que exige la contraseña actual.
export function noSobreSiMismo() {
  return (req: Request, res: Response, next: NextFunction) => {
    const idUsuario = req.usuario?.id_usuario;
    if (!idUsuario) {
      res.status(401).send({ message: 'Token no proporcionado' });
      return;
    }

    if (idUsuario === Number(req.params.id)) {
      logger.warn(
        { evento: 'CAMBIO_DE_ACCESO_DENEGADO', actor: req.usuario?.usuario, ruta: req.path, ip: req.ip },
        'Intento de modificar los propios privilegios',
      );
      res.status(403).send({ message: 'No puede realizar esta acción sobre su propia cuenta' });
      return;
    }

    next();
  };
}

// R-09: igual que noSobreSiMismo pero para roles. El ":id" de la ruta es un rol; se rechaza si
// es el rol que tiene asignado quien hace la petición (si no, podría darse permisos editando
// su propio rol).
export function noSobreSuPropioRol() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const idUsuario = req.usuario?.id_usuario;
      if (!idUsuario) {
        res.status(401).send({ message: 'Token no proporcionado' });
        return;
      }

      const usuarioService = req.container.resolve('usuarioService') as UsuarioServiceInterface;
      const usuario = await usuarioService.obtenerUsuarioPorId(idUsuario);

      if (usuario?.id_rol && usuario.id_rol === Number(req.params.id)) {
        logger.warn(
          { evento: 'CAMBIO_DE_ACCESO_DENEGADO', actor: req.usuario?.usuario, ruta: req.path, ip: req.ip },
          'Intento de modificar el propio rol',
        );
        res.status(403).send({ message: 'No puede modificar el rol que usted tiene asignado' });
        return;
      }

      next();
    } catch {
      res.status(500).send({ message: 'Error al validar la acción solicitada' });
    }
  };
}

// Para rutas que un usuario consulta sobre sí mismo (p. ej. sus propios permisos
// efectivos justo después del login, cuando el frontend todavía no sabe qué permisos
// tiene y por lo tanto no se le puede exigir ninguno). No valida permisos de módulo,
// solo que el :id de la ruta sea el mismo usuario autenticado por el token.
export function requierePropioUsuario() {
  return (req: Request, res: Response, next: NextFunction) => {
    const idUsuario = req.usuario?.id_usuario;
    if (!idUsuario) {
      res.status(401).send({ message: 'Token no proporcionado' });
      return;
    }

    const idSolicitado = Number(req.params.id);
    if (idUsuario !== idSolicitado) {
      res.status(403).send({ message: 'No tiene permisos para realizar esta acción' });
      return;
    }

    next();
  };
}
