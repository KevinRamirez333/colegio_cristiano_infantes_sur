import { CicloEscolar } from './domain/cicloEscolar';

export interface CicloEscolarRepository {
  crear(ciclo: CicloEscolar): Promise<number>;
  obtenerCiclos(): Promise<CicloEscolar[]>;
  obtenerCicloPorId(id: number): Promise<CicloEscolar | null>;
  obtenerCicloActivo(): Promise<CicloEscolar | null>;
  actualizarCiclo(id: number, ciclo: CicloEscolar): Promise<void>;
  cerrarCiclo(id: number): Promise<void>;
  reabrirCiclo(id: number): Promise<void>;
  cerrarTodosMenos(id: number | null): Promise<void>;
}
