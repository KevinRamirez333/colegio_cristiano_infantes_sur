import { PagoUniforme, PagoUniformeConDetalle } from '../repositories/domain/pagoUniforme';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { DatosReportePagosUniformes } from './reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/datosReportePagosUniformes';

export interface LineaPagoUniforme {
  id_uniforme_talla: number;
  id_alumno: string;
  cantidad: number;
}

export interface PagoUniformeServiceInterface {
  crearPago(
    idEncargado: number,
    fecha: string,
    detalle: LineaPagoUniforme[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number>;
  obtenerPagos(): Promise<PagoUniforme[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoUniformeConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosUniformes>;
}
