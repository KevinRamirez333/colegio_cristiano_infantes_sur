import { PagoInscripcion, PagoInscripcionConDetalle } from './domain/pagoInscripcion';
import { DetallePagoInscripcion } from './domain/detallePagoInscripcion';

export interface PagoInscripcionRepository {
  crearPagoConDetalle(pago: PagoInscripcion, lineas: DetallePagoInscripcion[]): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoInscripcion[]>;
  obtenerPagoPorId(id: number): Promise<PagoInscripcion | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null>;
  anularPago(id: number): Promise<void>;
  existePagoActivoParaAlumnoYCiclo(idAlumno: string, idCiclo: number): Promise<boolean>;
  // Grado pagado en el pago de inscripción activo del alumno para ese ciclo (null si no
  // tiene ninguno). Usado por Inscripciones para restringir a qué grado puede asignarse.
  obtenerGradoPagado(idAlumno: string, idCiclo: number): Promise<{ id_grado: number; grado: string } | null>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoInscripcionConDetalle[]>;
}
