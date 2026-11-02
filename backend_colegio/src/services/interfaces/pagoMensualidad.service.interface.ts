import {
  FiltrosPagosMensualidad,
  PagoMensualidadConDetalle,
  PaginaPagosMensualidad,
} from '../repositories/domain/pagoMensualidad';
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
  // `estado` llega como texto libre desde la URL; el servicio lo valida y normaliza.
  obtenerPagos(
    filtros: Partial<Omit<FiltrosPagosMensualidad, 'estado'>> & { estado?: string },
  ): Promise<PaginaPagosMensualidad>;
  obtenerMesesDelCicloActivo(): Promise<MesPendiente[]>;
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
