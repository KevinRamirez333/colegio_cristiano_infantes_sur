import { PagoInscripcion, PagoInscripcionConDetalle } from './domain/pagoInscripcion';
import { DetallePagoInscripcion } from './domain/detallePagoInscripcion';

export interface PagoInscripcionRepository {
  crearPagoConDetalle(pago: PagoInscripcion, lineas: DetallePagoInscripcion[]): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoInscripcion[]>;
  obtenerPagoPorId(id: number): Promise<PagoInscripcion | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null>;
  anularPago(id: number): Promise<void>;
  existePagoActivoParaAlumnoYCiclo(idAlumno: string, idCiclo: number): Promise<boolean>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoInscripcionConDetalle[]>;
}
