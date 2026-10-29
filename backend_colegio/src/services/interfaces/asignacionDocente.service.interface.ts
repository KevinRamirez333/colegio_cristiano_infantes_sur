import { AsignacionDocente } from '../repositories/domain/asignacionDocente';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface AsignacionDocenteServiceInterface {
  crearAsignacion(asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerAsignaciones(): Promise<AsignacionDocente[]>;
  obtenerAsignacionesDeEmpleado(idEmpleado: number): Promise<AsignacionDocente[]>;
  editarAsignacion(id: number, asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<void>;
  activarAsignacion(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarAsignacion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
