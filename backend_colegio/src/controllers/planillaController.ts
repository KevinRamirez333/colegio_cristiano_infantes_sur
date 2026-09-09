import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PlanillaServiceInterface } from '../services/interfaces/planilla.service.interface';
import { Planilla } from '../services/repositories/domain/planilla';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/planillas')
export class PlanillaController {
  constructor(private planillaService: PlanillaServiceInterface) {}
  @GET()
  @before(requierePermiso('salarios', 'ver'))
  public async obtenerPlanillas(req: any, res: any) {
    try {
      const planillas = await this.planillaService.obtenerPlanillas();
      res.status(200).send(planillas);
    } catch (error) {
      res.status(500).send('Error al obtener las planillas');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('salarios', 'ver'))
  public async obtenerPlanillaPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const planilla = await this.planillaService.obtenerPlanillaConDetalle(id);
      if (planilla) {
        res.status(200).send(planilla);
      } else if (planilla === null) {
        res.status(404).send({ message: 'Planilla no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la planilla');
    }
  }
  @POST()
  @before(requierePermiso('salarios', 'crear'))
  public async crearPlanilla(req: any, res: any) {
    try {
      const { id_ciclo, mes, anio, fecha_pago } = req.body;
      const id = await this.planillaService.crearPlanilla({
        id_ciclo,
        mes,
        anio,
        fecha_pago,
      } as Planilla);
      res.status(201).send({ id_planilla: id, message: 'Planilla generada exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'Error al generar la planilla' });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('salarios', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoPlanilla(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.planillaService.activarPlanilla(id);
        res.status(200).send({ message: 'Planilla activada exitosamente' });
      } else {
        await this.planillaService.desactivarPlanilla(id);
        res.status(200).send({ message: 'Planilla desactivada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la planilla');
    }
  }
}
