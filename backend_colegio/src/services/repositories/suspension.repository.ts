import { Suspension } from './domain/suspension';

export interface SuspensionRepository {
  crearSuspension(suspension: Suspension): Promise<number>;
  obtenerSuspensiones(): Promise<Suspension[]>;
  obtenerSuspensionPorId(id: number): Promise<Suspension | null>;
  editarSuspension(id: number, suspension: Suspension): Promise<void>;
  activarSuspension(id: number): Promise<void>;
  anularSuspension(id: number): Promise<void>;
}
