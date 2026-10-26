import { DescuentoInscripcion, HistorialDescuentoInscripcion } from './domain/descuentoInscripcion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface DescuentoInscripcionRepository {
  obtenerPorCiclo(idCiclo: number): Promise<DescuentoInscripcion>;
  // motivo solo es obligatorio cuando ya existía una configuración para ese ciclo
  // (edición); si es la primera vez, se ignora.
  guardar(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]>;
}
