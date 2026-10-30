import { Horario } from '../repositories/domain/horario';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteHorarios, FiltroReporteHorarios } from './reportes/reportesAcademicos/reportesHorarios/horarios/datosReporteHorarios';

export interface HorarioServiceInterface {
  crearHorario(horario: Horario, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerHorarios(): Promise<Horario[]>;
  editarHorario(id: number, horario: Horario, infoAutor: InfoAutorBitacora): Promise<void>;
  activarHorario(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarHorario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  generarDatosReporteHorarios(filtro: FiltroReporteHorarios): Promise<DatosReporteHorarios>;
}
