import { PagoMensualidad, PagoMensualidadConDetalle } from '../repositories/domain/pagoMensualidad';
import { ControlMensualidadFila, MesPendiente } from '../repositories/domain/controlMensualidad';
import { DatosReportePagosMensualidades } from './reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/datosReportePagosMensualidades';
import { DatosReporteSolvenciaMensualidadAlumno } from './reportes/reportesFinancieros/reportesPagoMensualidad/solvenciaMensualidadAlumno/datosReporteSolvenciaMensualidadAlumno';

export interface LineaPagoMensualidad {
  id_alumno: string;
  id_inscripcion: number;
  mes: number;
  anio: number;
}

export interface PagoMensualidadServiceInterface {
  crearPago(
    idEncargado: number,
    numeroComprobante: string,
    fecha: string,
    detalle: LineaPagoMensualidad[],
  ): Promise<number>;
  obtenerPagos(): Promise<PagoMensualidad[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null>;
  anularPago(id: number): Promise<void>;
  obtenerMesesPendientes(idInscripcion: number): Promise<MesPendiente[]>;
  obtenerControlMensualidades(
    mes: number,
    anio: number,
    idGrado?: number | null,
    idGradoSeccion?: number | null,
  ): Promise<ControlMensualidadFila[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosMensualidades>;
  generarDatosReporteSolvencia(idAlumno: string, idCiclo: number): Promise<DatosReporteSolvenciaMensualidadAlumno>;
}
