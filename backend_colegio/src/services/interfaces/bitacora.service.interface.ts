import { FiltrosBitacora, PaginaBitacora } from '../repositories/domain/bitacora';

export interface BitacoraServiceInterface {
  obtenerBitacora(filtros: Partial<Omit<FiltrosBitacora, 'accion'>> & { accion?: string }): Promise<PaginaBitacora>;
  obtenerProcesos(): Promise<string[]>;
}
