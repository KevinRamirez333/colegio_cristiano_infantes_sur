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
  obtenerAsignacionActivaDeClase(
    idMateria: number,
    idGrado: number,
    idSeccion: number,
    idCiclo: number,
  ): Promise<AsignacionActivaDeClase | null>;
  actualizarAsignacion(id: number, asignacion: AsignacionDocente): Promise<void>;
  activarAsignacion(id: number): Promise<void>;
  desactivarAsignacion(id: number): Promise<void>;
}
