import { Inscripcion } from '../repositories/domain/inscripcion';
import { TrasladoInscripcion } from '../repositories/inscripcion.repository';
import { DatosReporteAlumnosInscritos } from './reportes/reportesAcademicos/reportesInscripciones/alumnosInscritos/datosReporteAlumnosInscritos';

export interface InscripcionServiceInterface {
  crearInscripcion(idAlumno: string, idSeccion: number, fechaInscripcion: string): Promise<number>;
  obtenerInscripciones(): Promise<Inscripcion[]>;
  cambiarSeccion(
    id: number,
    idSeccion: number,
    observacion: string | null,
    fechaTraslado: string,
  ): Promise<void>;
  activarInscripcion(id: number): Promise<void>;
  desactivarInscripcion(id: number): Promise<void>;
  obtenerHistorialTraslados(id: number): Promise<TrasladoInscripcion[]>;
  // idSeccion null = todas las secciones del grado.
  generarDatosReporteAlumnosInscritos(idGrado: number, idSeccion: number | null): Promise<DatosReporteAlumnosInscritos>;
}
