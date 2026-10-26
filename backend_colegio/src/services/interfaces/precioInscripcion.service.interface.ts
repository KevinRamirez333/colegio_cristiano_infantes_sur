import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from '../repositories/domain/precioInscripcion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface PrecioInscripcionServiceInterface {
  obtenerPrecios(idCiclo: number): Promise<PrecioInscripcionGrado[]>;
  guardarPrecios(
    idGrados: number[],
    idCiclo: number,
    monto: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  cambiarEstado(idPrecioInscripcion: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]>;
}
