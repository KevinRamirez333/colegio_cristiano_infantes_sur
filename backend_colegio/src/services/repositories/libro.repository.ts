import { Libro } from './domain/libro';
import { LibroGrado } from './domain/libroGrado';
import { HistorialPrecioLibro } from './domain/historialPrecioLibro';
import { InfoAutorBitacora } from './domain/bitacora';

export interface LibroRepository {
  crearLibro(libro: Libro, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
  obtenerLibroPorNombre(nombre: string): Promise<Libro | null>;
  // motivo solo es obligatorio cuando el monto cambia respecto al valor actual; si
  // nombre/descripción/existencias cambian pero el monto no, es opcional.
  actualizarLibro(id: number, libro: Libro, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  activarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerGradosDeLibro(idLibro: number): Promise<LibroGrado[]>;
  asignarGradoALibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarGradoDeLibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idLibro: number): Promise<HistorialPrecioLibro[]>;
}
