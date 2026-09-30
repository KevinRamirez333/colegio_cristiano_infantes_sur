import { DatosDashboard } from './dashboard/datosDashboard';

export interface DashboardServiceInterface {
  obtenerDatos(): Promise<DatosDashboard>;
}
