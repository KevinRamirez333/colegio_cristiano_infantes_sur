import { Libro } from './domain/libro';
import { LibroGrado } from './domain/libroGrado';

export interface LibroRepository {
  crearLibro(libro: Libro): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
  obtenerLibroPorNombre(nombre: string): Promise<Libro | null>;
  actualizarLibro(id: number, libro: Libro): Promise<void>;
  activarLibro(id: number): Promise<void>;
  desactivarLibro(id: number): Promise<void>;
  obtenerGradosDeLibro(idLibro: number): Promise<LibroGrado[]>;
  asignarGradoALibro(idLibro: number, idGrado: number): Promise<void>;
  desactivarGradoDeLibro(idLibro: number, idGrado: number): Promise<void>;
}
