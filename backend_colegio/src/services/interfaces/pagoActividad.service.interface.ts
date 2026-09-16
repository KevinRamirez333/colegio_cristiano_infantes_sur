import { PagoActividad, PagoActividadConDetalle } from '../repositories/domain/pagoActividad';
import { DatosReportePagosActividades } from './reportes/reportesFinancieros/reportesPagoActividad/ingresoActividad/datosReportePagosActividades';

export interface LineaPagoActividad {
  id_actividad: number;
  id_alumno: string;
}

export interface PagoActividadServiceInterface {
  crearPago(idEncargado: number, fecha: string, detalle: LineaPagoActividad[]): Promise<number>;
  obtenerPagos(): Promise<PagoActividad[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoActividadConDetalle | null>;
  anularPago(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosActividades>;
}
