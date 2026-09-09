import { TipoEgreso } from './domain/tipoEgreso';

export interface TipoEgresoRepository {
  crearTipoEgreso(tipo: TipoEgreso): Promise<number>;
  obtenerTiposEgreso(): Promise<TipoEgreso[]>;
  obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null>;
  obtenerTipoEgresoPorNombre(nombre: string): Promise<TipoEgreso | null>;
  actualizarTipoEgreso(id: number, tipo: TipoEgreso): Promise<void>;
  activarTipoEgreso(id: number): Promise<void>;
  desactivarTipoEgreso(id: number): Promise<void>;
}
