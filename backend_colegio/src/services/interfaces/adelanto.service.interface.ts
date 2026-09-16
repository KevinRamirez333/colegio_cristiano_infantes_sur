import { Adelanto } from '../repositories/domain/adelanto';
import { DatosReporteAdelantos } from './reportes/reportesFinancieros/reportesAdelantos/adelantos/datosReporteAdelantos';

export interface AdelantoServiceInterface {
  crearAdelanto(adelanto: Adelanto): Promise<number>;
  obtenerAdelantos(): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  actualizarAdelanto(id: number, adelanto: Adelanto): Promise<void>;
  anularAdelanto(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteAdelantos>;
}
