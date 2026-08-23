import { DescuentoInscripcion, HistorialDescuentoInscripcion } from './domain/descuentoInscripcion';

export interface DescuentoInscripcionRepository {
  obtenerPorCiclo(idCiclo: number): Promise<DescuentoInscripcion>;
  // motivo/fechaModificacion solo son obligatorios cuando ya existía una
  // configuración para ese ciclo (edición); si es la primera vez, se ignoran.
  guardar(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]>;
}
