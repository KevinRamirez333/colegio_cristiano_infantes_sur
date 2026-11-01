import { Alumno } from '../repositories/domain/alumno';
import { EncargadoDeAlumno } from '../repositories/domain/encargadoDeAlumno';
import { AlumnoSelector, ResultadoActivacionAlumno } from '../repositories/alumno.repository';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface AlumnoServiceInterface {
  crearAlumno(alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<string>;
  obtenerAlumnos(): Promise<Alumno[]>;
  obtenerAlumnosSelector(): Promise<AlumnoSelector[]>;
  obtenerAlumnoPorId(id: string): Promise<Alumno | null>;
  desactivarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<ResultadoActivacionAlumno>;
  actualizarAlumno(id: string, alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerEncargadosDeAlumno(idAlumno: string): Promise<EncargadoDeAlumno[]>;
  vincularEncargadoAAlumno(idAlumno: string, idEncargado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desvincularEncargadoDeAlumno(
    idAlumno: string,
    idEncargado: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void>;
}
