import { Horario } from '../repositories/domain/horario';
import { DatosReporteHorarios, FiltroReporteHorarios } from './reportes/reportesAcademicos/reportesHorarios/horarios/datosReporteHorarios';

export interface HorarioServiceInterface {
  crearHorario(horario: Horario): Promise<number>;
  obtenerHorarios(): Promise<Horario[]>;
  editarHorario(id: number, horario: Horario): Promise<void>;
  activarHorario(id: number): Promise<void>;
  desactivarHorario(id: number): Promise<void>;
  generarDatosReporteHorarios(filtro: FiltroReporteHorarios): Promise<DatosReporteHorarios>;
}
