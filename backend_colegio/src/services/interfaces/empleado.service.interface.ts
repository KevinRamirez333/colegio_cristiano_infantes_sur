import { Empleado } from '../repositories/domain/empleado';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { EmpleadoSelector } from '../repositories/empleado.repository';
import { DatosReportePersonal, FiltroReportePersonal } from './reportes/reportesAdministrativos/reportesPersonal/personal/datosReportePersonal';

export interface EmpleadoServiceInterface {
  crearEmpleado(empleado: Empleado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEmpleados(): Promise<Empleado[]>;
  obtenerEmpleadosSelector(): Promise<EmpleadoSelector[]>;
  obtenerEmpleadoPorId(id: number): Promise<Empleado | null>;
  desactivarEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  // `motivoCambio` es obligatorio solo si cambia el salario base.
  actualizarEmpleado(
    id: number,
    empleado: Empleado,
    infoAutor: InfoAutorBitacora,
    motivoCambio?: string,
  ): Promise<void>;
  generarDatosReporte(filtro: FiltroReportePersonal): Promise<DatosReportePersonal>;
}
