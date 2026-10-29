import { Talla } from '../repositories/domain/talla';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface TallaServiceInterface {
  crearTalla(talla: Talla, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTallas(): Promise<Talla[]>;
  obtenerTallaPorId(id: number): Promise<Talla | null>;
  actualizarTalla(id: number, talla: Talla, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTalla(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTalla(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
