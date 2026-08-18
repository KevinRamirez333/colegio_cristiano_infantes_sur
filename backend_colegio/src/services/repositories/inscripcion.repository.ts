import { Inscripcion } from './domain/inscripcion';

export interface TrasladoInscripcion {
  id_traslado: number;
  id_inscripcion: number;
  grado_origen: string;
  seccion_origen: string;
  grado_destino: string;
  seccion_destino: string;
  observacion: string | null;
  fecha_traslado: string;
}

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
  obtenerInscripcionesActivasPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<Inscripcion[]>;
  obtenerInscripcionesActivasPorSeccionYCiclo(idSeccion: number, idCiclo: number): Promise<Inscripcion[]>;
  actualizarSeccion(id: number, idSeccion: number): Promise<void>;
  activarInscripcion(id: number): Promise<void>;
  desactivarInscripcion(id: number): Promise<void>;
  registrarTraslado(
    idInscripcion: number,
    idSeccionOrigen: number,
    idSeccionDestino: number,
    observacion: string | null,
    fechaTraslado: string,
  ): Promise<void>;
  obtenerTrasladosDeInscripcion(idInscripcion: number): Promise<TrasladoInscripcion[]>;
}
