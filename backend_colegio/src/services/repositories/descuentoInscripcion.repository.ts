import { DescuentoInscripcion } from './domain/descuentoInscripcion';

export interface DescuentoInscripcionRepository {
  obtenerPorCiclo(idCiclo: number): Promise<DescuentoInscripcion>;
  guardar(idCiclo: number, fechaLimite: string | null, montoDescuento: number): Promise<void>;
}
