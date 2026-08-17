import { GET, PATCH, POST, route } from 'awilix-express';
import { InscripcionServiceInterface } from '../services/interfaces/inscripcion.service.interface';

@route('/inscripciones')
export class InscripcionController {
  constructor(private inscripcionService: InscripcionServiceInterface) {}
  @GET()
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
  public async cambiarSeccion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_seccion } = req.body;
      await this.inscripcionService.cambiarSeccion(id, id_seccion);
      res.status(200).send({ message: 'Sección actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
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
