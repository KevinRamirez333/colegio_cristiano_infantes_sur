import { Inscripcion } from '../repositories/domain/inscripcion';
import { TrasladoInscripcion } from '../repositories/inscripcion.repository';
import { DatosReporteAlumnosInscritos } from './reportes/reportesAcademicos/reportesInscripciones/alumnosInscritos/datosReporteAlumnosInscritos';

export interface InscripcionServiceInterface {
  crearInscripcion(idAlumno: string, idGradoSeccion: number, fechaInscripcion: string): Promise<number>;
  obtenerInscripciones(): Promise<Inscripcion[]>;
  // Grado pagado en el pago de inscripción activo del alumno para el ciclo activo (null
  // si no tiene ninguno registrado). Insumo del formulario de creación en el frontend.
  obtenerGradoPagadoDeAlumno(idAlumno: string): Promise<{ id_grado: number; grado: string; nivel: string } | null>;
  cambiarSeccion(
    id: number,
    idGradoSeccion: number,
    observacion: string | null,
    fechaTraslado: string,
  ): Promise<void>;
  activarInscripcion(id: number): Promise<void>;
  desactivarInscripcion(id: number): Promise<void>;
  obtenerHistorialTraslados(id: number): Promise<TrasladoInscripcion[]>;
  // idGradoSeccion null = todas las secciones del grado.
  generarDatosReporteAlumnosInscritos(
    idGrado: number,
    idGradoSeccion: number | null,
  ): Promise<DatosReporteAlumnosInscritos>;
}
