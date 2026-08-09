import { NivelEducativo } from './domain/nivelEducativo';

export interface NivelEducativoRepository {
  crearNivel(nivel: NivelEducativo): Promise<number>;
  obtenerNiveles(): Promise<NivelEducativo[]>;
  obtenerNivelPorId(id: number): Promise<NivelEducativo | null>;
  obtenerNivelPorNombre(nombre: string): Promise<NivelEducativo | null>;
  actualizarNivel(id: number, nivel: NivelEducativo): Promise<void>;
  activarNivel(id: number): Promise<void>;
  desactivarNivel(id: number): Promise<void>;
}
