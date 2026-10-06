import { CicloEscolar } from '../repositories/domain/cicloEscolar';
import { HistorialAnulacionCiclo } from '../repositories/domain/historialAnulacionCiclo';
import { HistorialFechaFinCiclo } from '../repositories/domain/historialFechaFinCiclo';

export interface CicloEscolarServiceInterface {
  crearCiclo(ciclo: CicloEscolar): Promise<number>;
  obtenerCiclos(): Promise<CicloEscolar[]>;
  obtenerTodosCiclos(): Promise<CicloEscolar[]>;
  obtenerCicloPorId(id: number): Promise<CicloEscolar | null>;
  actualizarCiclo(id: number, idUsuario: number, ciclo: CicloEscolar, motivo?: string): Promise<void>;
  cerrarCiclo(id: number): Promise<void>;
  reabrirCiclo(id: number): Promise<void>;
  anularCiclo(id: number, idUsuario: number, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacionCiclo[]>;
  obtenerHistorialFechaFin(id: number): Promise<HistorialFechaFinCiclo[]>;
}
