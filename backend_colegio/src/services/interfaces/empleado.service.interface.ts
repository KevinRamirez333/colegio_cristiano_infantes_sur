import { Empleado } from '../repositories/domain/empleado';
import { DatosReportePersonal, FiltroReportePersonal } from './reportes/reportesAdministrativos/reportesPersonal/personal/datosReportePersonal';

export interface EmpleadoServiceInterface {
  crearEmpleado(empleado: Empleado): Promise<number>;
  obtenerEmpleados(): Promise<Empleado[]>;
  obtenerEmpleadoPorId(id: number): Promise<Empleado | null>;
  desactivarEmpleado(id: number): Promise<void>;
  activarEmpleado(id: number): Promise<void>;
  actualizarEmpleado(id: number, empleado: Empleado): Promise<void>;
  generarDatosReporte(filtro: FiltroReportePersonal): Promise<DatosReportePersonal>;
}
