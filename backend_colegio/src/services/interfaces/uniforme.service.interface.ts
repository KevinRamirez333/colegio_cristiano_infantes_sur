import { Uniforme } from '../repositories/domain/uniforme';
import { HistorialPrecioUniforme } from '../repositories/domain/historialPrecioUniforme';

export interface UniformeServiceInterface {
  crearUniforme(uniforme: Uniforme): Promise<number>;
  obtenerUniformes(): Promise<Uniforme[]>;
  obtenerUniformePorId(id: number): Promise<Uniforme | null>;
  actualizarUniforme(
    id: number,
    uniforme: Uniforme,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  activarUniforme(id: number): Promise<void>;
  desactivarUniforme(id: number): Promise<void>;
  obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]>;
}
