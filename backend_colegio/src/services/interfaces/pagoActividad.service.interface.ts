import { PagoActividad, PagoActividadConDetalle } from '../repositories/domain/pagoActividad';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { DatosReportePagosActividades } from './reportes/reportesFinancieros/reportesPagoActividad/ingresoActividad/datosReportePagosActividades';

export interface LineaPagoActividad {
  id_actividad: number;
  id_alumno: string;
}

export interface PagoActividadServiceInterface {
  crearPago(
    idEncargado: number,
    fecha: string,
    detalle: LineaPagoActividad[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number>;
  obtenerPagos(): Promise<PagoActividad[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoActividadConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosActividades>;
}
