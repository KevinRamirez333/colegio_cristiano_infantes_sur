import { Paquete } from './domain/paquete';
import { PaqueteLibro } from './domain/paqueteLibro';

export interface PaqueteRepository {
  crearPaquete(paquete: Paquete): Promise<number>;
  obtenerPaquetes(): Promise<Paquete[]>;
  obtenerPaquetePorId(id: number): Promise<Paquete | null>;
  obtenerPaquetePorNombreYGrado(nombre: string, id_grado: number): Promise<Paquete | null>;
  actualizarPaquete(id: number, paquete: Paquete): Promise<void>;
  activarPaquete(id: number): Promise<void>;
  desactivarPaquete(id: number): Promise<void>;
  obtenerLibrosDePaquete(idPaquete: number): Promise<PaqueteLibro[]>;
  asignarLibroAPaquete(idPaquete: number, idLibro: number): Promise<void>;
  desactivarLibroDePaquete(idPaquete: number, idLibro: number): Promise<void>;
}
