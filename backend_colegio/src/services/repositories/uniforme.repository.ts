import { Uniforme } from './domain/uniforme';
import { HistorialPrecioUniforme } from './domain/historialPrecioUniforme';
import { InfoAutorBitacora } from './domain/bitacora';

export interface UniformeRepository {
  crearUniforme(uniforme: Uniforme, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerUniformes(): Promise<Uniforme[]>;
  obtenerUniformePorId(id: number): Promise<Uniforme | null>;
  obtenerUniformePorNombre(nombre: string): Promise<Uniforme | null>;
  // motivo solo es obligatorio cuando el monto cambia respecto al valor actual; si
  // nombre/descripción cambian pero el monto no, es opcional.
  actualizarUniforme(id: number, uniforme: Uniforme, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  activarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]>;
}
