import { AsignacionDocente } from './domain/asignacionDocente';
import { InfoAutorBitacora } from './domain/bitacora';

export interface AsignacionActivaDeClase {
  id_asignacion: number;
  id_empleado: number;
  catedratico: string;
}

export interface AsignacionDocenteRepository {
  crearAsignacion(asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<number>;
  // Asignaciones masivas: todas en una sola transacción, una entrada de bitácora por cada una.
  crearAsignaciones(asignaciones: AsignacionDocente[], infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerAsignacionesPorCiclo(idCiclo: number): Promise<AsignacionDocente[]>;
  obtenerAsignacionesDeEmpleado(idEmpleado: number, idCiclo: number): Promise<AsignacionDocente[]>;
  obtenerAsignacionPorId(id: number): Promise<AsignacionDocente | null>;
  // El ciclo ya no se pasa aparte: id_grado_seccion ya lo implica.
  obtenerAsignacionActivaDeClase(idMateria: number, idGradoSeccion: number): Promise<AsignacionActivaDeClase | null>;
  actualizarAsignacion(id: number, asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<void>;
  activarAsignacion(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarAsignacion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
