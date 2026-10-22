import { Talla } from './domain/talla';

export interface TallaRepository {
  crearTalla(talla: Talla): Promise<number>;
  obtenerTallas(): Promise<Talla[]>;
  obtenerTallaPorId(id: number): Promise<Talla | null>;
  obtenerTallaPorNombre(nombre: string): Promise<Talla | null>;
  actualizarTalla(id: number, talla: Talla): Promise<void>;
  activarTalla(id: number): Promise<void>;
  desactivarTalla(id: number): Promise<void>;
  // true si algún pago de uniformes (vigente o anulado) usó esta talla.
  tallaTuvoVentas(id: number): Promise<boolean>;
}
