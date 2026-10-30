import { Libro } from '../repositories/domain/libro';
import { LibroGrado } from '../repositories/domain/libroGrado';
import { HistorialPrecioLibro } from '../repositories/domain/historialPrecioLibro';
import { TipoMovimientoExistencia } from '../repositories/domain/movimientoExistencia';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface LibroServiceInterface {
  crearLibro(libro: Libro, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
  actualizarLibro(id: number, libro: Libro, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  registrarMovimiento(
    id: number,
    tipo: TipoMovimientoExistencia,
    cantidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void>;
  activarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerGradosDeLibro(idLibro: number): Promise<LibroGrado[]>;
  asignarGradoALibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarGradoDeLibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idLibro: number): Promise<HistorialPrecioLibro[]>;
}
