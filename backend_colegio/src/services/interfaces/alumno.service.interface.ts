import { Alumno } from '../repositories/domain/alumno';
import { EncargadoDeAlumno } from '../repositories/domain/encargadoDeAlumno';
import { AlumnoSelector } from '../repositories/alumno.repository';

export interface AlumnoServiceInterface {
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
