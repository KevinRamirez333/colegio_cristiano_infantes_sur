import { PagoUniforme, PagoUniformeConDetalle } from '../repositories/domain/pagoUniforme';
import { DatosReportePagosUniformes } from './reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/datosReportePagosUniformes';

export interface LineaPagoUniforme {
  id_uniforme_talla: number;
  id_alumno: string;
  cantidad: number;
}

export interface PagoUniformeServiceInterface {
  crearPago(idEncargado: number, fecha: string, detalle: LineaPagoUniforme[]): Promise<number>;
  obtenerPagos(): Promise<PagoUniforme[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoUniformeConDetalle | null>;
  anularPago(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosUniformes>;
}
