import { Adelanto } from '../repositories/domain/adelanto';

export interface AdelantoServiceInterface {
  crearAdelanto(adelanto: Adelanto): Promise<number>;
  obtenerAdelantos(): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  actualizarAdelanto(id: number, adelanto: Adelanto): Promise<void>;
  anularAdelanto(id: number): Promise<void>;
}
