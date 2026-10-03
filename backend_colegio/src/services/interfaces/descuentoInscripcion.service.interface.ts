import { DescuentoInscripcion, HistorialDescuentoInscripcion } from '../repositories/domain/descuentoInscripcion';

export interface DescuentoInscripcionServiceInterface {
  obtenerDescuento(idCiclo: number): Promise<DescuentoInscripcion>;
  guardarDescuento(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]>;
}
