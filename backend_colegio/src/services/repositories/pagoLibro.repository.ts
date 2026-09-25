import { PagoLibro, PagoLibroConDetalle } from './domain/pagoLibro';
import { DetallePagoLibro } from './domain/detallePagoLibro';
import { ResumenLibroVendido } from '../interfaces/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/resumenLibroVendido';
import { ResumenPaqueteVendido } from '../interfaces/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/resumenPaqueteVendido';

export interface PagoLibroRepository {
  crearPagoConDetalle(pago: PagoLibro, lineas: DetallePagoLibro[]): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoLibro[]>;
  obtenerPagoPorId(id: number): Promise<PagoLibro | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoLibroConDetalle | null>;
  anularPago(id: number): Promise<void>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoLibroConDetalle[]>;
  obtenerResumenLibrosVendidos(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ResumenLibroVendido[]>;
  obtenerResumenPaquetesVendidos(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ResumenPaqueteVendido[]>;
}
