import { Cargo } from '../repositories/domain/cargo';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface CargoServiceInterface {
  crearCargo(cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerCargos(): Promise<Cargo[]>;
  obtenerCargoPorId(id: number): Promise<Cargo | null>;
  actualizarCargo(id: number, cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<void>;
  activarCargo(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarCargo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
