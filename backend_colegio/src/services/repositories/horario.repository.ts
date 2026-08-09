import { Horario } from './domain/horario';

export interface ChoqueHorario {
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  materia: string;
}

export interface HorarioRepository {
  crearHorario(horario: Horario): Promise<number>;
  obtenerHorariosPorCiclo(idCiclo: number): Promise<Horario[]>;
  obtenerHorarioPorId(id: number): Promise<Horario | null>;
  actualizarHorario(id: number, horario: Horario): Promise<void>;
  activarHorario(id: number): Promise<void>;
  desactivarHorario(id: number): Promise<void>;
  existeChoqueHorario(
    idEmpleado: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idCiclo: number,
    idHorarioExcluir?: number,
  ): Promise<ChoqueHorario | null>;
}
