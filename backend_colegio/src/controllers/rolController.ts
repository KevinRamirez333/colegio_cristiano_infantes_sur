import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { RolService } from '../services/rol.service';
import { Rol } from '../services/repositories/domain/rol';
import { noSobreSuPropioRol, requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { registrarCambioDeAcceso } from '../common/utils/registrarCambioDeAcceso';
@route('/roles')
export class RolController {
  constructor(private rolService: RolService) {}
  @GET()
  @before(requierePermiso('roles', 'ver'))
  public async obtenerTodosRoles(req: Request, res: Response) {
    try {
      const roles = await this.rolService.obtenerTodosRoles();
      res.status(200).send(roles);
    } catch (error) {
      res.status(500).send('Error al obtener los roles');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usa el combo de rol de Gestión de Usuarios: basta con tener permiso de "ver" en
  // esa pantalla, no hace falta el de roles.
  @route('/selector')
  @GET()
  @before(requierePermiso(['roles', 'ver'], ['usuarios', 'ver']))
  public async obtenerRolesSelector(req: Request, res: Response) {
    try {
      const roles = await this.rolService.obtenerRolesSelector();
      res.status(200).send(roles);
    } catch (error) {
      res.status(500).send('Error al obtener los roles');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('roles', 'ver'))
  public async obtenerRolPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const rol = await this.rolService.obtenerRolPorId(id);
      res.status(200).send(rol);
    } catch (error) {
      res.status(500).send('Error al obtener el rol');
    }
  }
  @POST()
  @before(requierePermiso('roles', 'crear'))
  public async crearRol(req: Request, res: Response) {
    try {
      const rol = req.body;
      const id = await this.rolService.crearRol(rol);
      res.status(201).send({ id });
    } catch (error) {
      res.status(500).send('Error al crear el rol');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('roles', 'editar'))
  public async actualizarRol(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const {nombre,descripcion} = req.body;
      await this.rolService.actualizarRol(id, {nombre,descripcion} as Rol);
      res.status(200).send('Rol actualizado correctamente');
    } catch (error) {
      res.status(500).send('Error al actualizar el rol');
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('roles', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoRol(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      if (activo) {
        await this.rolService.activarRol(id);
        registrarCambioDeAcceso(req, 'ACTIVAR_ROL', { tipo: 'rol', id });
        res.status(200).send('Rol activado correctamente');
      } else {
        await this.rolService.desactivarRol(id);
        registrarCambioDeAcceso(req, 'DESACTIVAR_ROL', { tipo: 'rol', id });
        res.status(200).send('Rol desactivado correctamente');
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del rol');
    }
  }
  @route('/:id/permisos')
  @GET()
  @before(requierePermiso('roles', 'gestionar-permisos'))
  public async obtenerPermisosDeRol(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const permisos = await this.rolService.obtenerPermisosDeRol(id);
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos del rol');
    }
  }
  @route('/:id/permisos')
  @PUT()
  @before([requierePermiso('roles', 'gestionar-permisos'), noSobreSuPropioRol()])
  public async asignarPermisosARol(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { idsPermiso } = req.body;
      await this.rolService.asignarPermisos(id, idsPermiso);
      registrarCambioDeAcceso(req, 'ASIGNAR_PERMISOS_A_ROL', { tipo: 'rol', id }, { idsPermiso });
      res.status(200).send('Permisos asignados correctamente al rol');
    } catch (error) {
      res.status(500).send('Error al asignar los permisos al rol');
    }
  }
}
