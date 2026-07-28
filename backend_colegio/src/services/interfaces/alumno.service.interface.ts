import { Alumno } from '../repositories/domain/alumno';

export interface AlumnoServiceInterface {
  crearAlumno(alumno: Alumno): Promise<string>;
  obtenerAlumnos(): Promise<Alumno[]>;
  obtenerAlumnoPorId(id: string): Promise<Alumno | null>;
  desactivarAlumno(id: string): Promise<void>;
  activarAlumno(id: string): Promise<void>;
  actualizarAlumno(id: string, alumno: Alumno): Promise<void>;
}
