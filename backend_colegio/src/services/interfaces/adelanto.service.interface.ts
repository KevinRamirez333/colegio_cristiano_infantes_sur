import { Adelanto } from '../repositories/domain/adelanto';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteAdelantos } from './reportes/reportesFinancieros/reportesAdelantos/adelantos/datosReporteAdelantos';

export interface AdelantoServiceInterface {
  crearAdelanto(adelanto: Adelanto): Promise<number>;
  obtenerAdelantos(): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  actualizarAdelanto(id: number, adelanto: Adelanto): Promise<void>;
  anularAdelanto(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteAdelantos>;
}
