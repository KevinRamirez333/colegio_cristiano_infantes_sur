import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from './domain/precioInscripcion';

export interface PrecioInscripcionRepository {
  obtenerPreciosPorCiclo(idCiclo: number): Promise<PrecioInscripcionGrado[]>;
  // motivo/fechaModificacion solo son obligatorios cuando ya existía un precio
  // para ese grado+ciclo (edición); si es la primera vez, se ignoran.
  guardarPrecio(
    idGrado: number,
    idCiclo: number,
    monto: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  cambiarEstado(idPrecioInscripcion: number, activo: boolean): Promise<void>;
  obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]>;
}
