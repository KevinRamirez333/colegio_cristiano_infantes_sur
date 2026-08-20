import { Uniforme } from '../repositories/domain/uniforme';

export interface UniformeServiceInterface {
  crearUniforme(uniforme: Uniforme): Promise<number>;
  obtenerUniformes(): Promise<Uniforme[]>;
  obtenerUniformePorId(id: number): Promise<Uniforme | null>;
  actualizarUniforme(id: number, uniforme: Uniforme): Promise<void>;
  activarUniforme(id: number): Promise<void>;
  desactivarUniforme(id: number): Promise<void>;
}
