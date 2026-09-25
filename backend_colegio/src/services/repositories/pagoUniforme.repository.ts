import { PagoUniforme, PagoUniformeConDetalle } from './domain/pagoUniforme';
import { DetallePagoUniforme } from './domain/detallePagoUniforme';

export interface PagoUniformeRepository {
  crearPagoConDetalle(pago: PagoUniforme, lineas: DetallePagoUniforme[]): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoUniforme[]>;
  obtenerPagoPorId(id: number): Promise<PagoUniforme | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoUniformeConDetalle | null>;
  anularPago(id: number): Promise<void>;
  obtenerPagosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<PagoUniformeConDetalle[]>;
}
