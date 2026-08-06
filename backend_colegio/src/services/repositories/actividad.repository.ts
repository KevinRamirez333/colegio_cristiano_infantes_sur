import { Actividad } from './domain/actividad';

export interface ActividadRepository {
  crearActividad(actividad: Actividad): Promise<number>;
  obtenerActividades(): Promise<Actividad[]>;
  obtenerActividadPorId(id: number): Promise<Actividad | null>;
  actualizarActividad(id: number, actividad: Actividad): Promise<void>;
  activarActividad(id: number): Promise<void>;
  anularActividad(id: number): Promise<void>;
}
