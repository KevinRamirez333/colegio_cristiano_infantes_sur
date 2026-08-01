import { Libro } from '../repositories/domain/libro';

export interface LibroServiceInterface {
  crearLibro(libro: Libro): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
  actualizarLibro(id: number, libro: Libro): Promise<void>;
  activarLibro(id: number): Promise<void>;
  desactivarLibro(id: number): Promise<void>;
}
