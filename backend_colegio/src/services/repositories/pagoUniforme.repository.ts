import { PagoUniforme, PagoUniformeConDetalle } from './domain/pagoUniforme';
import { DetallePagoUniforme } from './domain/detallePagoUniforme';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

export interface PagoUniformeRepository {
  crearPagoConDetalle(
    pago: PagoUniforme,
    lineas: DetallePagoUniforme[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoUniforme[]>;
  obtenerPagoPorId(id: number): Promise<PagoUniforme | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoUniformeConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idPago: number): Promise<HistorialAnulacion[]>;
  obtenerPagosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<PagoUniformeConDetalle[]>;
}
