import { Inscripcion } from '../repositories/domain/inscripcion';

export interface InscripcionServiceInterface {
  crearInscripcion(idAlumno: string, idSeccion: number, fechaInscripcion: string): Promise<number>;
  obtenerInscripciones(): Promise<Inscripcion[]>;
  cambiarSeccion(id: number, idSeccion: number): Promise<void>;
  activarInscripcion(id: number): Promise<void>;
  desactivarInscripcion(id: number): Promise<void>;
}
