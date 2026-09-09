import { UsuarioServiceInterface } from '../interfaces/usuario.service.interface';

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
type AccionRequerida = string | ((req: any) => string);

export function requierePermiso(modulo: string, accion: AccionRequerida) {
  return async (req: any, res: any, next: any) => {
    try {
      const idUsuario = req.usuario?.id_usuario;
      if (!idUsuario) {
        res.status(401).send({ message: 'Token no proporcionado' });
        return;
      }

      const usuarioService = req.container.resolve('usuarioService') as UsuarioServiceInterface;
      const permisosEfectivos = await usuarioService.obtenerPermisosEfectivos(idUsuario);

      const accionRequerida = typeof accion === 'function' ? accion(req) : accion;
      const moduloNormalizado = normalizar(modulo);
      const accionNormalizada = normalizar(accionRequerida);

      const tienePermiso = permisosEfectivos.some(
        (permiso) =>
          normalizar(permiso.modulo) === moduloNormalizado &&
          normalizar(permiso.accion) === accionNormalizada,
      );

      if (!tienePermiso) {
        res.status(403).send({ message: 'No tiene permisos para realizar esta acción' });
        return;
      }

      next();
    } catch {
      res.status(500).send({ message: 'Error al validar los permisos del usuario' });
    }
  };
}
