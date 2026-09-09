import { GET, PATCH, POST, before, route } from 'awilix-express';
import { SuspensionServiceInterface } from '../services/interfaces/suspension.service.interface';
import { Suspension } from '../services/repositories/domain/suspension';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/suspensiones')
export class SuspensionController {
  constructor(private suspensionService: SuspensionServiceInterface) {}
  @GET()
  @before(requierePermiso('suspensiones', 'ver'))
  public async obtenerSuspensiones(req: any, res: any) {
    try {
      const suspensiones = await this.suspensionService.obtenerSuspensiones();
      res.status(200).send(suspensiones);
    } catch (error) {
      res.status(500).send('Error al obtener las suspensiones');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('suspensiones', 'ver'))
  public async obtenerSuspensionPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const suspension = await this.suspensionService.obtenerSuspensionPorId(id);
      if (suspension) {
        res.status(200).send(suspension);
      } else if (suspension === null) {
        res.status(404).send({ message: 'Suspensión no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la suspensión');
    }
  }
  @POST()
  @before(requierePermiso('suspensiones', 'crear'))
  public async crearSuspension(req: any, res: any) {
    try {
      const { id_alumno, motivo, fecha_inicio, fecha_fin, observaciones } = req.body;
      const id = await this.suspensionService.crearSuspension({
        id_alumno,
        motivo,
        fecha_inicio,
        fecha_fin,
        observaciones,
      } as Suspension);
      res.status(201).send({ id_suspension: id, message: 'Suspensión creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('suspensiones', 'editar'))
  public async editarSuspension(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { motivo, fecha_inicio, fecha_fin, observaciones } = req.body;
      await this.suspensionService.editarSuspension(id, { motivo, fecha_inicio, fecha_fin, observaciones } as Suspension);
      res.status(200).send({ message: 'Suspensión actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('suspensiones', (req: any) => (req.body.activo ? 'activar' : 'anular')))
  public async actualizarEstadoSuspension(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.suspensionService.activarSuspension(id);
        res.status(200).send({ message: 'Suspensión activada exitosamente' });
      } else {
        await this.suspensionService.anularSuspension(id);
        res.status(200).send({ message: 'Suspensión anulada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la suspensión');
    }
  }
}
