import { Horario } from '../repositories/domain/horario';

export interface HorarioServiceInterface {
  crearHorario(horario: Horario): Promise<number>;
  obtenerHorarios(): Promise<Horario[]>;
  editarHorario(id: number, horario: Horario): Promise<void>;
  activarHorario(id: number): Promise<void>;
  desactivarHorario(id: number): Promise<void>;
}
