import { TipoEgreso } from './domain/tipoEgreso';
import { InfoAutorBitacora } from './domain/bitacora';

export interface TipoEgresoRepository {
  crearTipoEgreso(tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTiposEgreso(): Promise<TipoEgreso[]>;
  obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null>;
  obtenerTipoEgresoPorNombre(nombre: string): Promise<TipoEgreso | null>;
  actualizarTipoEgreso(id: number, tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTipoEgreso(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTipoEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
