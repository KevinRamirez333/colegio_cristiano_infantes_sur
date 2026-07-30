import { Alumno } from './domain/alumno';
import { EncargadoDeAlumno } from './domain/encargadoDeAlumno';

export interface AlumnoRepository {
  crearAlumno(alumno: Alumno): Promise<string>;
  obtenerAlumnos(): Promise<Alumno[]>;
  obtenerAlumnoPorId(id: string): Promise<Alumno | null>;
  desactivarAlumno(id: string): Promise<void>;
  activarAlumno(id: string): Promise<void>;
  actualizarAlumno(id: string, alumno: Alumno): Promise<void>;
  obtenerEncargadosDeAlumno(idAlumno: string): Promise<EncargadoDeAlumno[]>;
  vincularEncargadoAAlumno(idAlumno: string, idEncargado: number): Promise<void>;
  desvincularEncargadoDeAlumno(idAlumno: string, idEncargado: number): Promise<void>;
}
