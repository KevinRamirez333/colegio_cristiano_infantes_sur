import { GET, PATCH, POST, before, route } from 'awilix-express';
import { SeccionServiceInterface } from '../services/interfaces/seccion.service.interface';
import { Seccion } from '../services/repositories/domain/seccion';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/secciones')
export class SeccionController {
  constructor(private seccionService: SeccionServiceInterface) {}
  // Sin permiso de módulo: calificaciones, inscripciones, asignaciones-docente y
  // control-mensualidades también consultan este listado como referencia.
  @GET()
  public async obtenerSecciones(req: any, res: any) {
    try {
      const secciones = await this.seccionService.obtenerSecciones();
      res.status(200).send(secciones);
    } catch (error) {
      res.status(500).send('Error al obtener las secciones');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('secciones', 'ver'))
  public async obtenerSeccionPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const seccion = await this.seccionService.obtenerSeccionPorId(id);
      if (seccion) {
        res.status(200).send(seccion);
      } else if (seccion === null) {
        res.status(404).send({ message: 'Sección no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la sección');
    }
  }
  @POST()
  @before(requierePermiso('secciones', 'crear'))
  public async crearSeccion(req: any, res: any) {
    try {
      const { id_grado, nombre, capacidad } = req.body;
      const id = await this.seccionService.crearSeccion({
        id_grado,
        nombre,
        capacidad,
      } as Seccion);
      res.status(201).send({ id_seccion: id, message: 'Sección creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('secciones', 'editar'))
  public async actualizarSeccion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_grado, nombre, capacidad } = req.body;
      await this.seccionService.actualizarSeccion(id, {
        id_grado,
        nombre,
        capacidad,
      } as Seccion);
      res.status(200).send({ message: 'Sección actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('secciones', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoSeccion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.seccionService.activarSeccion(id);
        res.status(200).send({ message: 'Sección activada exitosamente' });
      } else {
        await this.seccionService.desactivarSeccion(id);
        res.status(200).send({ message: 'Sección desactivada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la sección');
    }
  }
}
