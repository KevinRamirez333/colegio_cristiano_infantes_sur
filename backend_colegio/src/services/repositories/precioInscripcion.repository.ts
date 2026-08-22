import { PrecioInscripcionGrado } from './domain/precioInscripcion';

export interface PrecioInscripcionRepository {
  obtenerPreciosPorCiclo(idCiclo: number): Promise<PrecioInscripcionGrado[]>;
  guardarPrecio(idGrado: number, idCiclo: number, monto: number): Promise<void>;
  cambiarEstado(idPrecioInscripcion: number, activo: boolean): Promise<void>;
}
