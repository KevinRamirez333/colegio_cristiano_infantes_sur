import { Adelanto } from '../repositories/domain/adelanto';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosEditablesAdelanto } from '../repositories/adelanto.repository';
import { DatosReporteAdelantos } from './reportes/reportesFinancieros/reportesAdelantos/adelantos/datosReporteAdelantos';

export interface AdelantoServiceInterface {
  // La fecha es opcional (por defecto, hoy). `motivoBitacora` es obligatorio solo si la fecha
  // elegida no es la de hoy.
  crearAdelanto(adelanto: Adelanto, infoAutor: InfoAutorBitacora, motivoBitacora?: string): Promise<number>;
  obtenerAdelantos(): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  actualizarAdelanto(
    id: number,
    datos: DatosEditablesAdelanto,
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string,
  ): Promise<void>;
  anularAdelanto(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteAdelantos>;
}
