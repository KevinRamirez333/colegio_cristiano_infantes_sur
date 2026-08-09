import { NivelEducativo } from '../repositories/domain/nivelEducativo';

export interface NivelEducativoServiceInterface {
  crearNivel(nivel: NivelEducativo): Promise<number>;
  obtenerNiveles(): Promise<NivelEducativo[]>;
  obtenerNivelPorId(id: number): Promise<NivelEducativo | null>;
  actualizarNivel(id: number, nivel: NivelEducativo): Promise<void>;
  activarNivel(id: number): Promise<void>;
  desactivarNivel(id: number): Promise<void>;
}
