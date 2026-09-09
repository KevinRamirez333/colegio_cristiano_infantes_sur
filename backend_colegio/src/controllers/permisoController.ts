import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PermisoService } from '../services/permiso.service';
import { Permiso } from '../services/repositories/domain/permiso';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
@route('/permisos')
export class PermisoController {
  constructor(private permisoService: PermisoService) {}
  // Sin permiso de módulo: roles y usuarios también consultan este catálogo completo
  // para armar la matriz de permisos y las excepciones por usuario.
  @GET()
  public async obtenerTodosPermisos(req: any, res: any) {
    try {
      const permisos = await this.permisoService.obtenerTodosPermisos();
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('permisos', 'ver'))
  public async obtenerPermisoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const permiso = await this.permisoService.obtenerPermisoPorId(id);
      res.status(200).send(permiso);
    } catch (error) {
      res.status(500).send('Error al obtener el permiso');
    }
  }
  @POST()
  @before(requierePermiso('permisos', 'crear'))
  public async crearPermiso(req: any, res: any) {
    try {
      const { codigo, modulo, accion, nombre, descripcion } = req.body;
      const id = await this.permisoService.crearPermiso({
        codigo,
        modulo,
        accion,
        nombre,
        descripcion,
      } as Permiso);
      res.status(201).send({ id });
    } catch (error) {
      res.status(500).send('Error al crear el permiso');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('permisos', 'editar'))
  public async actualizarPermiso(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { modulo, accion, nombre, descripcion } = req.body;
      await this.permisoService.actualizarPermiso(id, {
        modulo,
        accion,
        nombre,
        descripcion,
      } as Permiso);
      res.status(200).send('Permiso actualizado correctamente');
    } catch (error) {
      res.status(500).send('Error al actualizar el permiso');
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('permisos', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoPermiso(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.permisoService.activarPermiso(id);
        res.status(200).send('Permiso activado correctamente');
      } else {
        await this.permisoService.desactivarPermiso(id);
        res.status(200).send('Permiso desactivado correctamente');
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del permiso');
    }
  }
}
