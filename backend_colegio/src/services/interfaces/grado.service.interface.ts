import { Grado } from '../repositories/domain/grado';

export interface GradoServiceInterface {
  crearGrado(grado: Grado): Promise<number>;
  obtenerGrados(): Promise<Grado[]>;
  obtenerGradoPorId(id: number): Promise<Grado | null>;
  actualizarGrado(id: number, grado: Grado): Promise<void>;
  activarGrado(id: number): Promise<void>;
  desactivarGrado(id: number): Promise<void>;
}
