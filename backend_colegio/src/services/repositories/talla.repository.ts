import { Talla } from './domain/talla';
import { InfoAutorBitacora } from './domain/bitacora';

export interface TallaRepository {
  crearTalla(talla: Talla, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTallas(): Promise<Talla[]>;
  obtenerTallaPorId(id: number): Promise<Talla | null>;
  obtenerTallaPorNombre(nombre: string): Promise<Talla | null>;
  actualizarTalla(id: number, talla: Talla, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTalla(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTalla(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  // true si algún pago de uniformes (vigente o anulado) usó esta talla.
  tallaTuvoVentas(id: number): Promise<boolean>;
}
