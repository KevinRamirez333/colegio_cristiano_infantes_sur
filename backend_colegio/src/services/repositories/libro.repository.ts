import { Libro } from './domain/libro';
import { LibroGrado } from './domain/libroGrado';
import { HistorialPrecioLibro } from './domain/historialPrecioLibro';
import { TipoMovimientoExistencia } from './domain/movimientoExistencia';
import { InfoAutorBitacora } from './domain/bitacora';

export interface LibroRepository {
  crearLibro(libro: Libro, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerLibros(): Promise<Libro[]>;
  obtenerLibroPorId(id: number): Promise<Libro | null>;
  obtenerLibroPorNombre(nombre: string): Promise<Libro | null>;
  // motivo solo es obligatorio cuando el monto cambia respecto al valor actual; si
  // nombre/descripción/editorial cambian pero el monto no, es opcional. No toca las existencias.
  actualizarLibro(id: number, libro: Libro, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  // Entrada o salida de inventario: suma o resta `cantidad` y siempre lleva motivo.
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
