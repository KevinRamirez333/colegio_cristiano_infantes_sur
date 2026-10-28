import { PagoInscripcion, PagoInscripcionConDetalle } from '../repositories/domain/pagoInscripcion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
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
    infoAutor: InfoAutorBitacora,
  ): Promise<number>;
  obtenerPagos(): Promise<PagoInscripcion[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosInscripcion>;
}
