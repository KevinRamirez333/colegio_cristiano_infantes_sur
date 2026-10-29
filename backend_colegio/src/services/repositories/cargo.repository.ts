import { Cargo } from './domain/cargo';
import { InfoAutorBitacora } from './domain/bitacora';

export interface CargoRepository {
  crearCargo(cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerCargos(): Promise<Cargo[]>;
  obtenerCargoPorId(id: number): Promise<Cargo | null>;
  actualizarCargo(id: number, cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<void>;
  activarCargo(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarCargo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
