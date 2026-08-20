import { Uniforme } from './domain/uniforme';

export interface UniformeRepository {
  crearUniforme(uniforme: Uniforme): Promise<number>;
  obtenerUniformes(): Promise<Uniforme[]>;
  obtenerUniformePorId(id: number): Promise<Uniforme | null>;
  obtenerUniformePorNombre(nombre: string): Promise<Uniforme | null>;
  actualizarUniforme(id: number, uniforme: Uniforme): Promise<void>;
  activarUniforme(id: number): Promise<void>;
  desactivarUniforme(id: number): Promise<void>;
}
