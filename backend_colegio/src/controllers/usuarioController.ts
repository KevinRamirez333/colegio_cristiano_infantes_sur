import { GET, PATCH, POST, PUT, before, route } from 'awilix-router-core';
import { Request, Response } from 'express';
import { UsuarioServiceInterface } from '../services/interfaces/usuario.service.interface';
import {
  noSobreSiMismo,
  requierePermiso,
  requierePropioUsuario,
} from '../services/middlewares/autorizacion.middleware';
import { validarCuerpo, validarParametros } from '../services/middlewares/validacion.middleware';
import {
  validacionActualizarEmailUsuario,
  validacionActualizarEstado,
  validacionActualizarNombreUsuario,
  validacionAsignarRolUsuario,
  validacionCambiarPassword,
  validacionCrearUsuario,
  validacionParametrosUsuario,
  validacionPermisoEspecial,
  validacionResetearPassword,
  validacionSoloMotivo,
} from '../common/validaciones/usuario.validacion';
import { registrarCambioDeAcceso } from '../common/utils/registrarCambioDeAcceso';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/usuarios')
export class UsuarioController {
  constructor(private usuarioService: UsuarioServiceInterface) {}
  @POST()
  @before([requierePermiso('usuarios', 'crear'), validarCuerpo(validacionCrearUsuario)])
  public async crearUsuario(req: Request, res: Response) {
    try {
      const { nombre_usuario, password_hash, id_empleado, email, id_rol } = req.body;
      const id = await this.usuarioService.crearUsuario(
        nombre_usuario,
        password_hash,
        id_empleado,
        email,
        id_rol,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_usuario: id, message: 'Usuario creado exitosamente' });
    } catch (error: any) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al crear el usuario') });
    }
  }
  @GET()
  @before(requierePermiso('usuarios', 'ver'))
  public async obtenerUsuarios(req: Request, res: Response) {
    try {
      const usuarios = await this.usuarioService.obtenerUsuarios();
      res.status(200).send(usuarios);
    } catch (error: any) {
      res.status(500).send('Error al obtener los usuarios');
    }
  }
  @GET()
  @route('/:id')
  @before([requierePermiso('usuarios', 'ver'), validarParametros(validacionParametrosUsuario)])
  public async obtenerUsuarioPorId(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const usuario = await this.usuarioService.obtenerUsuarioPorId(id);
      if (usuario) {
        res.status(200).send(usuario);
      } else if (usuario === null) {
        res.status(404).send({ message: 'Usuario no encontrado' });
      }
    } catch (error: any) {
      res.status(500).send('Error al obtener el usuario');
    }
  }
  @PATCH()
  @route('/:id/estado')
  @before([
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionActualizarEstado),
    noSobreSiMismo(),
    requierePermiso('usuarios', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')),
  ])
  public async actualizarEstadoUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { activo, motivo } = req.body;
      if (activo) {
        await this.usuarioService.activarUsuario(id, obtenerInfoAutorBitacora(req));
        registrarCambioDeAcceso(req, 'ACTIVAR_USUARIO', { tipo: 'usuario', id });
        res.status(200).send({ message: 'Usuario activado exitosamente' });
      } else {
        await this.usuarioService.desactivarUsuario(id, obtenerInfoAutorBitacora(req), motivo);
        registrarCambioDeAcceso(req, 'DESACTIVAR_USUARIO', { tipo: 'usuario', id });
        res.status(200).send({ message: 'Usuario desactivado exitosamente' });
      }
    } catch (error: any) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del usuario') });
    }
  }
  @PATCH()
  @route('/:id/nombre')
  @before([
    requierePermiso('usuarios', 'editar'),
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionActualizarNombreUsuario),
  ])
  public async actualizarNombreUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { nombre } = req.body;
      await this.usuarioService.actualizarNombreUsuario(nombre, id, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Nombre del usuario actualizado exitosamente' });
    } catch (error: any) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el nombre del usuario') });
    }
  }
  @PATCH()
  @route('/:id/email')
  @before([
    requierePermiso('usuarios', 'editar'),
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionActualizarEmailUsuario),
  ])
  public async actualizarEmailUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { email } = req.body;
      await this.usuarioService.actualizarEmailUsuario(email, id, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Correo electrónico actualizado exitosamente' });
    } catch (error: any) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el correo del usuario') });
    }
  }
  @PATCH()
  @route('/:id/rol')
  @before([
    requierePermiso('usuarios', 'editar'),
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionAsignarRolUsuario),
    noSobreSiMismo(),
  ])
  public async actualizarRolUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { id_rol, motivo } = req.body;
      await this.usuarioService.asignarRolUsuario(id, id_rol, obtenerInfoAutorBitacora(req), motivo);
      registrarCambioDeAcceso(req, 'ASIGNAR_ROL', { tipo: 'usuario', id }, { id_rol });
      res.status(200).send({ message: 'Rol del usuario actualizado exitosamente' });
    } catch (error: any) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el rol del usuario') });
    }
  }
  @route('/:id/password')
  @PUT()
  @before([
    requierePermiso('usuarios', 'cambiar-contraseña'),
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionResetearPassword),
    noSobreSiMismo(),
  ])
  public async resetPassword(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { password: nuevaPassword, motivo } = req.body;

      const result = await this.usuarioService.resetPassword(
        id,
        nuevaPassword,
        obtenerInfoAutorBitacora(req),
        motivo,
      );
      registrarCambioDeAcceso(req, 'RESETEAR_PASSWORD', { tipo: 'usuario', id });

      res.send(result);
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: mensajeSeguro(err) });
    }
  }
  // Sin permiso de módulo: se consulta justo después del login, antes de que el
  // frontend sepa qué permisos tiene el usuario (es la fuente de esos permisos).
  // En su lugar, solo se permite que cada usuario consulte sus propios permisos.
  @GET()
  @route('/:id/permisos-efectivos')
  @before(requierePropioUsuario())
  public async obtenerPermisosEfectivos(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const permisos = await this.usuarioService.obtenerPermisosEfectivos(id);
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos efectivos del usuario');
    }
  }
  @GET()
  @route('/:id/permisos')
  @before([requierePermiso('usuarios', 'gestionar-permisos'), validarParametros(validacionParametrosUsuario)])
  public async obtenerPermisosEspecialesDeUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const permisos = await this.usuarioService.obtenerPermisosEspecialesDeUsuario(id);
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos especiales del usuario');
    }
  }
  @PUT()
  @route('/:id/permisos/:idPermiso')
  @before([
    requierePermiso('usuarios', 'gestionar-permisos'),
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionPermisoEspecial),
    noSobreSiMismo(),
  ])
  public async asignarPermisoEspecial(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const idPermiso = Number(req.params.idPermiso);
      const { permitido, motivo } = req.body;
      await this.usuarioService.asignarPermisoEspecial(
        id,
        idPermiso,
        permitido,
        obtenerInfoAutorBitacora(req),
        motivo,
      );
      registrarCambioDeAcceso(req, 'ASIGNAR_PERMISO_ESPECIAL', { tipo: 'usuario', id }, { idPermiso, permitido });
      res.status(200).send({ message: 'Permiso especial asignado correctamente' });
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al asignar el permiso especial') });
    }
  }
  @PATCH()
  @route('/:id/permisos/:idPermiso/estado')
  @before([
    requierePermiso('usuarios', 'gestionar-permisos'),
    validarParametros(validacionParametrosUsuario),
    validarCuerpo(validacionSoloMotivo),
    noSobreSiMismo(),
  ])
  public async desactivarPermisoEspecial(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const idPermiso = Number(req.params.idPermiso);
      const { motivo } = req.body;
      await this.usuarioService.desactivarPermisoEspecial(id, idPermiso, obtenerInfoAutorBitacora(req), motivo);
      registrarCambioDeAcceso(req, 'DESACTIVAR_PERMISO_ESPECIAL', { tipo: 'usuario', id }, { idPermiso });
      res.status(200).send({ message: 'Permiso especial desactivado correctamente' });
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al desactivar el permiso especial') });
    }
  }
  // Sin permiso de módulo ni :id en la ruta: es el usuario cambiando su propia
  // contraseña (autoservicio desde el menú), no una acción de administración sobre
  // otros usuarios. Por eso el id nunca se recibe por la URL (ahí cualquiera podría
  // poner el id de otro usuario): se toma del propio token ya verificado, así que
  // esta ruta jamás puede operar sobre una cuenta distinta a la que inició sesión.
  @route('/password')
  @PATCH()
  @before(validarCuerpo(validacionCambiarPassword))
  public async cambiarPassword(req: Request, res: Response) {
    try {
      const { PasswordActual, nuevaPassword } = req.body;
      if (!PasswordActual || !nuevaPassword) {
        return res.status(400).send({
          message: 'Contraseña actual y nueva son requeridas',
        });
      }
      // El id del usuario que inició sesión se obtiene del token JWT ya verificado, no de la URL ni del body.
      const usuarioId = (req as any).usuario.id_usuario;

      const resultado = await this.usuarioService.cambiarPassword(
        usuarioId,
        PasswordActual,
        nuevaPassword,
        obtenerInfoAutorBitacora(req),
      );

      res.send(resultado);
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: mensajeSeguro(err) });
    }
  }
}
