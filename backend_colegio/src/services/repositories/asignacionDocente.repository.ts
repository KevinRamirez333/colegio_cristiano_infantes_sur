import { AsignacionDocente } from './domain/asignacionDocente';

export interface AsignacionActivaDeClase {
  id_asignacion: number;
  id_empleado: number;
  catedratico: string;
}

export interface AsignacionDocenteRepository {
  crearAsignacion(asignacion: AsignacionDocente): Promise<number>;
  obtenerAsignacionesPorCiclo(idCiclo: number): Promise<AsignacionDocente[]>;
  obtenerAsignacionesDeEmpleado(idEmpleado: number, idCiclo: number): Promise<AsignacionDocente[]>;
  obtenerAsignacionPorId(id: number): Promise<AsignacionDocente | null>;
  // El ciclo ya no se pasa aparte: id_grado_seccion ya lo implica.
  obtenerAsignacionActivaDeClase(idMateria: number, idGradoSeccion: number): Promise<AsignacionActivaDeClase | null>;
  actualizarAsignacion(id: number, asignacion: AsignacionDocente): Promise<void>;
  activarAsignacion(id: number): Promise<void>;
  desactivarAsignacion(id: number): Promise<void>;
}
