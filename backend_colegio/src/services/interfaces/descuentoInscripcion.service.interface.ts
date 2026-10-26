import { DescuentoInscripcion, HistorialDescuentoInscripcion } from '../repositories/domain/descuentoInscripcion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface DescuentoInscripcionServiceInterface {
  obtenerDescuento(idCiclo: number): Promise<DescuentoInscripcion>;
  guardarDescuento(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]>;
}
