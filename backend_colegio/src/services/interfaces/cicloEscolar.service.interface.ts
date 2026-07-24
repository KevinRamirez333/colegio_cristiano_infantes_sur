import { CicloEscolar } from '../repositories/domain/cicloEscolar';

export interface CicloEscolarServiceInterface {
  crearCiclo(ciclo: CicloEscolar): Promise<number>;
  obtenerCiclos(): Promise<CicloEscolar[]>;
  obtenerCicloPorId(id: number): Promise<CicloEscolar | null>;
  actualizarCiclo(id: number, ciclo: CicloEscolar): Promise<void>;
  cerrarCiclo(id: number): Promise<void>;
  reabrirCiclo(id: number): Promise<void>;
}
