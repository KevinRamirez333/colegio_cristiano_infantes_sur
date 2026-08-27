import { Libro } from './domain/libro';
import { LibroGrado } from './domain/libroGrado';
import { HistorialPrecioLibro } from './domain/historialPrecioLibro';

export interface LibroRepository {
  crearLibro(libro: Libro): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
  obtenerLibroPorNombre(nombre: string): Promise<Libro | null>;
  // motivo/fechaModificacion solo son obligatorios cuando el monto cambia respecto al
  // valor actual; si nombre/descripción/existencias cambian pero el monto no, se ignoran.
  actualizarLibro(
    id: number,
    libro: Libro,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  activarLibro(id: number): Promise<void>;
  desactivarLibro(id: number): Promise<void>;
  obtenerGradosDeLibro(idLibro: number): Promise<LibroGrado[]>;
  asignarGradoALibro(idLibro: number, idGrado: number): Promise<void>;
  desactivarGradoDeLibro(idLibro: number, idGrado: number): Promise<void>;
  obtenerHistorialPrecio(idLibro: number): Promise<HistorialPrecioLibro[]>;
}
