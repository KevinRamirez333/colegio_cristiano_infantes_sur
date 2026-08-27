import { Libro } from '../repositories/domain/libro';
import { LibroGrado } from '../repositories/domain/libroGrado';
import { HistorialPrecioLibro } from '../repositories/domain/historialPrecioLibro';

export interface LibroServiceInterface {
  crearLibro(libro: Libro): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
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
