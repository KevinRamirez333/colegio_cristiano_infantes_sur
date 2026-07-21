import { GET, PATCH, POST, PUT, route } from 'awilix-router-core';
import { Request, Response } from 'express';
import { UsuarioServiceInterface } from '../services/interfaces/usuario.service.interface';

@route('/usuarios')
export class UsuarioController {
  constructor(private usuarioService: UsuarioServiceInterface) {}
  @POST()
  public async crearUsuario(req: Request, res: Response) {
    try {
      const { nombre_usuario, password_hash, id_empleado, email, id_rol } = req.body;
      const id = await this.usuarioService.crearUsuario(
        nombre_usuario,
        password_hash,
        id_empleado,
        email,
        id_rol,
      );
      res.status(201).send({ id_usuario: id, message: 'Usuario creado exitosamente' });
    } catch (error: any) {
      console.log(error);
      res.status(500).send('Error al crear el usuario');
    }
  }
  @GET()
  public async obtenerUsuarios(req: Request, res: Response) {
    try {
      const usuarios = await this.usuarioService.obtenerUsuarios();
      res.status(200).send(usuarios);
    } catch (error: any) {
      console.log(error);
      res.status(500).send('Error al obtener los usuarios');
    }
  }
  @GET()
  @route('/:id')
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
  @route('/desactivar/:id')
  public async desactivarUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await this.usuarioService.desactivarUsuario(id);
      res.status(200).send({ message: 'Usuario desactivado exitosamente' });
    } catch (error: any) {
      res.status(500).send('Error al desactivar el usuario');
    }
  }
  @PATCH()
  @route('/activar/:id')
  public async activarUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await this.usuarioService.activarUsuario(id);
      res.status(200).send({ message: 'Usuario activado exitosamente' });
    } catch (error: any) {
      res.status(500).send('Error al activar el usuario');
    }
  }
  @PATCH()
  @route('/actualizar-nombre/:id')
  public async actualizarNombreUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { nombre } = req.body;
      await this.usuarioService.actualizarNombreUsuario(nombre, id);
      res.status(200).send({ message: 'Nombre del usuario actualizado exitosamente' });
    } catch (error: any) {
      res.status(500).send('Error al actualizar el nombre del usuario');
    }
  }
  @PATCH()
  @route('/actualizar-rol/:id')
  public async actualizarRolUsuario(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { id_rol } = req.body;
      await this.usuarioService.asignarRolUsuario(id, id_rol);
      res.status(200).send({ message: 'Rol del usuario actualizado exitosamente' });
    } catch (error: any) {
      res.status(500).send('Error al actualizar el rol del usuario');
    }
  }
  @route('/reset-password/:id')
  @PATCH()
  public async resetPassword(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { password: nuevaPassword } = req.body;

      const result = await this.usuarioService.resetPassword(id, nuevaPassword);

      res.send(result);
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @GET()
  @route('/:id/permisos-efectivos')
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
  public async asignarPermisoEspecial(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const idPermiso = Number(req.params.idPermiso);
      const { permitido } = req.body;
      await this.usuarioService.asignarPermisoEspecial(id, idPermiso, permitido);
      res.status(200).send({ message: 'Permiso especial asignado correctamente' });
    } catch (error) {
      res.status(500).send('Error al asignar el permiso especial');
    }
  }
  @PATCH()
  @route('/:id/permisos/:idPermiso/desactivar')
  public async desactivarPermisoEspecial(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const idPermiso = Number(req.params.idPermiso);
      await this.usuarioService.desactivarPermisoEspecial(id, idPermiso);
      res.status(200).send({ message: 'Permiso especial desactivado correctamente' });
    } catch (error) {
      res.status(500).send('Error al desactivar el permiso especial');
    }
  }
  @route('/cambiar/password/:id')
@PATCH()
public async cambiarPassword(req: Request, res: Response) {
try {
const { PasswordActual, nuevaPassword } = req.body
if (!PasswordActual || !nuevaPassword) {
  return res.status(400).send({
    message: "Contraseña actual y nueva son requeridas"
  })
}
  const usuarioId = Number(req.params.id) // viene del JWT

  const resultado = await this.usuarioService.cambiarPassword(
    usuarioId,
    PasswordActual,
    nuevaPassword
  )
  
  res.send(resultado)
}
  catch(error){
    const err = error as Error;
    res.status(500).send({message: err.message});
  }
  
}
}
