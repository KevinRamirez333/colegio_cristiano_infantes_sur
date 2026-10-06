import { GET, before, route } from 'awilix-express';
import { DashboardServiceInterface } from '../services/interfaces/dashboard.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/dashboard')
export class DashboardController {
  constructor(private dashboardService: DashboardServiceInterface) {}

  @GET()
  @before(requierePermiso('Dashboard', 'Ver'))
  public async obtenerDatos(req: any, res: any) {
    try {
      const datos = await this.dashboardService.obtenerDatos();
      res.status(200).send(datos);
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'No se pudieron cargar los datos del dashboard' });
    }
  }

  @route('/resumen-mensual')
  @GET()
  @before(requierePermiso('Dashboard', 'Ver'))
  public async obtenerResumenMensual(req: any, res: any) {
    try {
      const mes = parseInt(req.query.mes);
      const anio = parseInt(req.query.anio);
      if (!mes || !anio) {
        res.status(400).json({ message: 'El mes y el año son requeridos' });
        return;
      }
      const resumen = await this.dashboardService.obtenerResumenMensual(mes, anio);
      res.status(200).send(resumen);
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'No se pudo cargar el resumen del mes' });
    }
  }
}
