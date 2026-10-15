import { Request, Response } from 'express';
import { GET, before, route } from 'awilix-express';
import { DashboardServiceInterface } from '../services/interfaces/dashboard.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';

@route('/dashboard')
export class DashboardController {
  constructor(private dashboardService: DashboardServiceInterface) {}

  @GET()
  @before(requierePermiso('Dashboard', 'Ver'))
  public async obtenerDatos(req: Request, res: Response) {
    try {
      const datos = await this.dashboardService.obtenerDatos();
      res.status(200).send(datos);
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'No se pudieron cargar los datos del dashboard') });
    }
  }

  @route('/resumen-mensual')
  @GET()
  @before(requierePermiso('Dashboard', 'Ver'))
  public async obtenerResumenMensual(req: Request, res: Response) {
    try {
      const mes = parseInt(String(req.query.mes));
      const anio = parseInt(String(req.query.anio));
      if (!mes || !anio) {
        res.status(400).json({ message: 'El mes y el año son requeridos' });
        return;
      }
      const resumen = await this.dashboardService.obtenerResumenMensual(mes, anio);
      res.status(200).send(resumen);
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'No se pudo cargar el resumen del mes') });
    }
  }
}
