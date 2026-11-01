import { PagoMensualidad, PagoMensualidadConDetalle } from '../repositories/domain/pagoMensualidad';
import { ControlMensualidadFila, MesPendiente } from '../repositories/domain/controlMensualidad';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReportePagosMensualidades } from './reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/datosReportePagosMensualidades';
import { DatosReporteSolvenciaMensualidadAlumno } from './reportes/reportesFinancieros/reportesPagoMensualidad/solvenciaMensualidadAlumno/datosReporteSolvenciaMensualidadAlumno';

export interface LineaPagoMensualidad {
  id_alumno: string;
  id_inscripcion: number;
  mes: number;
}

export interface PagoMensualidadServiceInterface {
  crearPago(
    idEncargado: number,
    numeroComprobante: string,
    fecha: string,
    detalle: LineaPagoMensualidad[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number>;
  obtenerPagos(): Promise<PagoMensualidad[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  obtenerMesesPendientes(idInscripcion: number): Promise<MesPendiente[]>;
  obtenerControlMensualidades(
    mes: number,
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
