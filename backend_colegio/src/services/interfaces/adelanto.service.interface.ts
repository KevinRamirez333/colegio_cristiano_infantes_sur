import { Adelanto } from '../repositories/domain/adelanto';
import { HistorialAnulacionAdelanto } from '../repositories/domain/historialAnulacionAdelanto';
import { DatosReporteAdelantos } from './reportes/reportesFinancieros/reportesAdelantos/adelantos/datosReporteAdelantos';

export interface AdelantoServiceInterface {
  crearAdelanto(adelanto: Adelanto): Promise<number>;
  obtenerAdelantos(): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  actualizarAdelanto(id: number, adelanto: Adelanto): Promise<void>;
  anularAdelanto(id: number, idUsuario: number, motivo: string, fechaAnulacion: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacionAdelanto[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteAdelantos>;
}
