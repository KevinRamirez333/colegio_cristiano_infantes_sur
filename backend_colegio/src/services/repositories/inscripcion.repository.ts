import { Inscripcion } from './domain/inscripcion';

export interface InscripcionRepository {
  crearOReactivarInscripcion(
    idAlumno: string,
    idSeccion: number,
    idCiclo: number,
    fechaInscripcion: string,
  ): Promise<number>;
  obtenerInscripcionesPorCiclo(idCiclo: number): Promise<Inscripcion[]>;
  obtenerInscripcionPorId(id: number): Promise<Inscripcion | null>;
  obtenerInscripcionActivaDeAlumnoEnCiclo(idAlumno: string, idCiclo: number): Promise<Inscripcion | null>;
  actualizarSeccion(id: number, idSeccion: number): Promise<void>;
  activarInscripcion(id: number): Promise<void>;
  desactivarInscripcion(id: number): Promise<void>;
}
