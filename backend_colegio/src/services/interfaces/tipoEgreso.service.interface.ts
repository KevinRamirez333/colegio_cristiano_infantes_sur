import { TipoEgreso } from '../repositories/domain/tipoEgreso';

export interface TipoEgresoServiceInterface {
  crearTipoEgreso(tipo: TipoEgreso): Promise<number>;
  obtenerTiposEgreso(): Promise<TipoEgreso[]>;
  obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null>;
  actualizarTipoEgreso(id: number, tipo: TipoEgreso): Promise<void>;
  activarTipoEgreso(id: number): Promise<void>;
  desactivarTipoEgreso(id: number): Promise<void>;
}
