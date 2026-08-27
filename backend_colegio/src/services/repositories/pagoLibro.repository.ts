import { PagoLibro, PagoLibroConDetalle } from './domain/pagoLibro';
import { DetallePagoLibro } from './domain/detallePagoLibro';

export interface PagoLibroRepository {
  crearPagoConDetalle(pago: PagoLibro, lineas: DetallePagoLibro[]): Promise<number>;
  obtenerPagos(): Promise<PagoLibro[]>;
  obtenerPagoPorId(id: number): Promise<PagoLibro | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoLibroConDetalle | null>;
  anularPago(id: number): Promise<void>;
}
