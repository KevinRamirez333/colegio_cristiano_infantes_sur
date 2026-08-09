import { GET, PATCH, POST, route } from 'awilix-express';
import { AsignacionDocenteServiceInterface } from '../services/interfaces/asignacionDocente.service.interface';
import { AsignacionDocente } from '../services/repositories/domain/asignacionDocente';

@route('/asignaciones-docente')
export class AsignacionDocenteController {
  constructor(private asignacionDocenteService: AsignacionDocenteServiceInterface) {}
  @GET()
  public async obtenerAsignaciones(req: any, res: any) {
    try {
      const asignaciones = await this.asignacionDocenteService.obtenerAsignaciones();
      res.status(200).send(asignaciones);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @POST()
  public async crearAsignacion(req: any, res: any) {
    try {
      const { id_empleado, id_materia, id_grado, id_seccion } = req.body;
      const id = await this.asignacionDocenteService.crearAsignacion({
        id_empleado,
        id_materia,
        id_grado,
        id_seccion,
      } as AsignacionDocente);
      res.status(201).send({ id_asignacion: id, message: 'Asignación creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async editarAsignacion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_empleado, id_materia, id_grado, id_seccion } = req.body;
      await this.asignacionDocenteService.editarAsignacion(id, {
        id_empleado,
        id_materia,
        id_grado,
        id_seccion,
      } as AsignacionDocente);
      res.status(200).send({ message: 'Asignación actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoAsignacion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.asignacionDocenteService.activarAsignacion(id);
        res.status(200).send({ message: 'Asignación activada exitosamente' });
      } else {
        await this.asignacionDocenteService.desactivarAsignacion(id);
        res.status(200).send({ message: 'Asignación desactivada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
