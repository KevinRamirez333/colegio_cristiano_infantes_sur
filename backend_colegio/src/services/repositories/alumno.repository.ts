import { Alumno } from './domain/alumno';
import { EncargadoDeAlumno } from './domain/encargadoDeAlumno';

// Fila para el selector de alumnos (/alumnos/selector): solo lo mínimo que necesitan
// los buscadores de inscripciones, pagos, suspensiones, encargados y entrega/recepción
// de documentos, sin el resto de datos del alumno (cui, fecha_nacimiento, genero,
// direccion, encargados). Ya viene filtrado solo a alumnos activos, por eso no trae
// el campo estado.
export interface AlumnoSelector {
  id_alumno: string;
  nombre: string;
  apellido: string;
}

export interface AlumnoRepository {
  crearAlumno(alumno: Alumno): Promise<string>;
  obtenerAlumnos(): Promise<Alumno[]>;
  obtenerAlumnosSelector(): Promise<AlumnoSelector[]>;
  obtenerAlumnoPorId(id: string): Promise<Alumno | null>;
  desactivarAlumno(id: string): Promise<void>;
  activarAlumno(id: string): Promise<void>;
  actualizarAlumno(id: string, alumno: Alumno): Promise<void>;
  obtenerEncargadosDeAlumno(idAlumno: string): Promise<EncargadoDeAlumno[]>;
  vincularEncargadoAAlumno(idAlumno: string, idEncargado: number): Promise<void>;
  desvincularEncargadoDeAlumno(idAlumno: string, idEncargado: number): Promise<void>;
}
