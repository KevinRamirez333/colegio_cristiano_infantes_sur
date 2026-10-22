import { Talla } from '../repositories/domain/talla';

export interface TallaServiceInterface {
  crearTalla(talla: Talla): Promise<number>;
  obtenerTallas(): Promise<Talla[]>;
  obtenerTallaPorId(id: number): Promise<Talla | null>;
  actualizarTalla(id: number, talla: Talla): Promise<void>;
  activarTalla(id: number): Promise<void>;
  desactivarTalla(id: number): Promise<void>;
}
