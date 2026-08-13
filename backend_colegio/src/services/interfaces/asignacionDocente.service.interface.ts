import { AsignacionDocente } from '../repositories/domain/asignacionDocente';

export interface AsignacionDocenteServiceInterface {
  crearAsignacion(asignacion: AsignacionDocente): Promise<number>;
  obtenerAsignaciones(): Promise<AsignacionDocente[]>;
  obtenerAsignacionesDeEmpleado(idEmpleado: number): Promise<AsignacionDocente[]>;
  editarAsignacion(id: number, asignacion: AsignacionDocente): Promise<void>;
  activarAsignacion(id: number): Promise<void>;
  desactivarAsignacion(id: number): Promise<void>;
}
