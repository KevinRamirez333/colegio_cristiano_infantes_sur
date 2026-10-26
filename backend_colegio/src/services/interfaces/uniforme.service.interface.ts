import { Uniforme } from '../repositories/domain/uniforme';
import { HistorialPrecioUniforme } from '../repositories/domain/historialPrecioUniforme';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface UniformeServiceInterface {
  crearUniforme(uniforme: Uniforme, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerUniformes(): Promise<Uniforme[]>;
  obtenerUniformePorId(id: number): Promise<Uniforme | null>;
  actualizarUniforme(id: number, uniforme: Uniforme, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  activarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]>;
}
