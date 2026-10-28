import { TipoEgreso } from '../repositories/domain/tipoEgreso';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface TipoEgresoServiceInterface {
  crearTipoEgreso(tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTiposEgreso(): Promise<TipoEgreso[]>;
  obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null>;
  actualizarTipoEgreso(id: number, tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTipoEgreso(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTipoEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
