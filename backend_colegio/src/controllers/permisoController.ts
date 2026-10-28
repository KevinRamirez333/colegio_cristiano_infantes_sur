import { Request, Response } from 'express';
import { GET, PATCH, before, route } from 'awilix-express';
import { PermisoService } from '../services/permiso.service';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
@route('/permisos')
export class PermisoController {
  constructor(private permisoService: PermisoService) {}
  @GET()
  @before(requierePermiso('permisos', 'ver'))
  public async obtenerTodosPermisos(req: Request, res: Response) {
    try {
      const permisos = await this.permisoService.obtenerTodosPermisos();
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usan la matriz Rol-Permiso y las excepciones por Usuario: basta con tener permiso
  // de gestionar esos permisos en cualquiera de esas pantallas, no hace falta el de
  // permisos.
  @route('/selector')
  @GET()
  @before(requierePermiso(['permisos', 'ver'], ['roles', 'gestionar-permisos'], ['usuarios', 'gestionar-permisos']))
  public async obtenerPermisosSelector(req: Request, res: Response) {
    try {
      const permisos = await this.permisoService.obtenerPermisosSelector();
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('permisos', 'ver'))
  public async obtenerPermisoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const permiso = await this.permisoService.obtenerPermisoPorId(id);
      res.status(200).send(permiso);
    } catch (error) {
      res.status(500).send('Error al obtener el permiso');
    }
  }
  // Los permisos no se crean desde la API: cada uno nace junto con la ruta que protege
  // (requierePermiso en el código), así que se da de alta por SQL al desarrollar. Tampoco se
  // aceptan código, módulo ni acción al editar: el control de acceso decide con ese par.
  @route('/:id')
  @PATCH()
  @before(requierePermiso('permisos', 'editar'))
  public async actualizarPermiso(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, descripcion } = req.body;
      await this.permisoService.actualizarPermiso(id, { nombre, descripcion }, obtenerInfoAutorBitacora(req));
      res.status(200).send('Permiso actualizado correctamente');
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el permiso') });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('permisos', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoPermiso(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.permisoService.activarPermiso(id, obtenerInfoAutorBitacora(req));
        res.status(200).send('Permiso activado correctamente');
      } else {
        await this.permisoService.desactivarPermiso(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send('Permiso desactivado correctamente');
      }
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del permiso') });
    }
  }
}
