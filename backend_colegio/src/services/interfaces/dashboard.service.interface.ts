import { DatosDashboard } from './dashboard/datosDashboard';
import { ResumenMes } from '../repositories/dashboard.repository';

export interface DashboardServiceInterface {
  obtenerDatos(): Promise<DatosDashboard>;
  obtenerResumenMensual(mes: number, anio: number): Promise<ResumenMes>;
}
