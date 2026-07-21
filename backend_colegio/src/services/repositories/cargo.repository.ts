import { Cargo } from './domain/cargo';

export interface CargoRepository {
  crearCargo(cargo: Cargo): Promise<number>;
  obtenerCargos(): Promise<Cargo[]>;
  obtenerCargoPorId(id: number): Promise<Cargo | null>;
  actualizarCargo(id: number, cargo: Cargo): Promise<void>;
  activarCargo(id: number): Promise<void>;
  desactivarCargo(id: number): Promise<void>;
}
