import { FiltrosBitacora, RegistroBitacora, TotalesPorAccion } from './domain/bitacora';

export interface BitacoraRepository {
  obtenerRegistros(filtros: FiltrosBitacora): Promise<RegistroBitacora[]>;
  contarRegistros(filtros: FiltrosBitacora): Promise<number>;
  // Cuenta por acción ignorando el filtro de acción, para las tarjetas de la pantalla.
  contarPorAccion(filtros: FiltrosBitacora): Promise<TotalesPorAccion>;
  obtenerProcesos(): Promise<string[]>;
}
