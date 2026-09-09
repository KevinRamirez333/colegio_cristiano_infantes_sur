import { GET, PATCH, POST, before, route } from 'awilix-express';
import { InscripcionServiceInterface } from '../services/interfaces/inscripcion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/inscripciones')
export class InscripcionController {
  constructor(private inscripcionService: InscripcionServiceInterface) {}
  @GET()
  @before(requierePermiso('inscripciones', 'ver'))
  public async obtenerInscripciones(req: any, res: any) {
    try {
      const inscripciones = await this.inscripcionService.obtenerInscripciones();
      res.status(200).send(inscripciones);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @POST()
  @before(requierePermiso('inscripciones', 'crear'))
  public async crearInscripcion(req: any, res: any) {
    try {
      const { id_alumno, id_seccion, fecha_inscripcion } = req.body;
      const id = await this.inscripcionService.crearInscripcion(id_alumno, id_seccion, fecha_inscripcion);
      res.status(201).send({ id_inscripcion: id, message: 'Inscripción registrada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('inscripciones', 'editar'))
  public async cambiarSeccion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_seccion, observacion, fecha_traslado } = req.body;
      await this.inscripcionService.cambiarSeccion(id, id_seccion, observacion ?? null, fecha_traslado);
      res.status(200).send({ message: 'Sección actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/traslados')
  @GET()
  @before(requierePermiso('inscripciones', 'ver'))
  public async obtenerHistorialTraslados(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const traslados = await this.inscripcionService.obtenerHistorialTraslados(id);
      res.status(200).send(traslados);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('inscripciones', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoInscripcion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.inscripcionService.activarInscripcion(id);
        res.status(200).send({ message: 'Inscripción activada exitosamente' });
      } else {
        await this.inscripcionService.desactivarInscripcion(id);
        res.status(200).send({ message: 'Inscripción desactivada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
