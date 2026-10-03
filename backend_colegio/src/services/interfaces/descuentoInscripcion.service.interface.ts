import { DescuentoInscripcion, HistorialDescuentoInscripcion } from '../repositories/domain/descuentoInscripcion';

export interface DescuentoInscripcionServiceInterface {
  obtenerDescuento(idCiclo?: number | null): Promise<DescuentoInscripcion>;
  guardarDescuento(
    idCiclo: number | null | undefined,
    fechaLimite: string | null,
    montoDescuento: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  obtenerHistorial(idCiclo?: number | null): Promise<HistorialDescuentoInscripcion[]>;
}
