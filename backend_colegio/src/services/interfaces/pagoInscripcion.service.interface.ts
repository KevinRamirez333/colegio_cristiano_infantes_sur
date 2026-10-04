import { PagoInscripcion, PagoInscripcionConDetalle } from '../repositories/domain/pagoInscripcion';
import { DatosReportePagosInscripcion } from './reportes/reportesFinancieros/reportesPagoInscripcion/ingresoInscripcion/datosReportePagosInscripcion';

export interface LineaPagoInscripcion {
  id_alumno: string;
  id_grado: number;
  // Descuento manual adicional (ej. hermanos, caso especial): monto libre decidido por
  // quien cobra, no automático. Si viene > 0, motivo_descuento es obligatorio.
  descuento_adicional?: number;
  motivo_descuento?: string | null;
}

export interface PagoInscripcionServiceInterface {
  crearPago(
    idEncargado: number,
    idCiclo: number,
    numeroComprobante: string,
    fecha: string,
    detalle: LineaPagoInscripcion[],
  ): Promise<number>;
  obtenerPagos(): Promise<PagoInscripcion[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null>;
  anularPago(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosInscripcion>;
}
