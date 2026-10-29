import { Alumno } from './domain/alumno';
import { EncargadoDeAlumno } from './domain/encargadoDeAlumno';
import { InfoAutorBitacora } from './domain/bitacora';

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
  crearAlumno(alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<string>;
  obtenerAlumnos(): Promise<Alumno[]>;
  obtenerAlumnosSelector(): Promise<AlumnoSelector[]>;
  obtenerAlumnoPorId(id: string): Promise<Alumno | null>;
  desactivarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarAlumno(id: string, infoAutor: InfoAutorBitacora): Promise<void>;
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
