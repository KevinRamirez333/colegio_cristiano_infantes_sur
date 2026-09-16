import { PagoLibro, PagoLibroConDetalle } from '../repositories/domain/pagoLibro';
import { DatosReportePagosLibros } from './reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/datosReportePagosLibros';

export interface LineaPagoLibro {
  id_alumno: string;
  tipo: 'libro' | 'paquete';
  id_libro?: number;
  id_paquete?: number;
}

export interface PagoLibroServiceInterface {
  crearPago(idEncargado: number, idCiclo: number, fecha: string, detalle: LineaPagoLibro[]): Promise<number>;
  obtenerPagos(): Promise<PagoLibro[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoLibroConDetalle | null>;
  anularPago(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosLibros>;
}
