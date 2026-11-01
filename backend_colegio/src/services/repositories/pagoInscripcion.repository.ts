import { PagoInscripcion, PagoInscripcionConDetalle } from './domain/pagoInscripcion';
import { DetallePagoInscripcion } from './domain/detallePagoInscripcion';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

export interface PagoInscripcionRepository {
  crearPagoConDetalle(
    pago: PagoInscripcion,
    lineas: DetallePagoInscripcion[],
    infoAutor: InfoAutorBitacora,
  ): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoInscripcion[]>;
  obtenerPagoPorId(id: number): Promise<PagoInscripcion | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idPago: number): Promise<HistorialAnulacion[]>;
  // Valida, antes de crear el pago, que el número de comprobante no se haya usado
  // ya en el mismo ciclo escolar.
  existeComprobanteEnCiclo(numeroComprobante: string, idCiclo: number): Promise<boolean>;
  existePagoActivoParaAlumnoYCiclo(idAlumno: string, idCiclo: number): Promise<boolean>;
  // true si algún alumno del pago ya tiene una inscripción activa (grado y sección
  // asignados) en el ciclo del pago. Se usa para bloquear la anulación del pago.
  tieneAlumnoAsignadoEnPago(idPago: number): Promise<boolean>;
  // Grado pagado en el pago de inscripción activo del alumno para ese ciclo (null si no
  // tiene ninguno). Usado por Inscripciones para restringir a qué grado puede asignarse.
  // `nivel` viene del JOIN a nivel_educativo: dos grados pueden compartir nombre entre
  // niveles (ej. "primero" de primaria vs. "primero" de básico), hace falta para distinguirlos.
  obtenerGradoPagado(
    idAlumno: string,
    idCiclo: number,
  ): Promise<{ id_grado: number; grado: string; nivel: string } | null>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoInscripcionConDetalle[]>;
}
