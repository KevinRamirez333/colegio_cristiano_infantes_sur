import { Actividad } from '../repositories/domain/actividad';

export interface ActividadServiceInterface {
  crearActividad(actividad: Actividad): Promise<number>;
  obtenerActividades(): Promise<Actividad[]>;
  obtenerActividadPorId(id: number): Promise<Actividad | null>;
  actualizarActividad(id: number, actividad: Actividad): Promise<void>;
  activarActividad(id: number): Promise<void>;
  anularActividad(id: number): Promise<void>;
}
