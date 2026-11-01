import { PagoLibro, PagoLibroConDetalle } from '../repositories/domain/pagoLibro';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { DatosReportePagosLibros } from './reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/datosReportePagosLibros';

export interface LineaPagoLibro {
  id_alumno: string;
  tipo: 'libro' | 'paquete';
  id_libro?: number;
  id_paquete?: number;
}

export interface PagoLibroServiceInterface {
  crearPago(
    idEncargado: number,
    idCiclo: number,
    fecha: string,
    detalle: LineaPagoLibro[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number>;
  obtenerPagos(): Promise<PagoLibro[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoLibroConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosLibros>;
}
