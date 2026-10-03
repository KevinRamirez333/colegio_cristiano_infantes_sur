import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from '../repositories/domain/precioInscripcion';

export interface PrecioInscripcionServiceInterface {
  obtenerPrecios(idCiclo?: number | null): Promise<PrecioInscripcionGrado[]>;
  guardarPrecios(
    idGrados: number[],
    idCiclo: number | null | undefined,
    monto: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  cambiarEstado(idPrecioInscripcion: number, activo: boolean): Promise<void>;
  obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]>;
}
