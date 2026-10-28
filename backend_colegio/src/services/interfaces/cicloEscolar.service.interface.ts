import { CicloEscolar } from '../repositories/domain/cicloEscolar';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { HistorialFechaFinCiclo } from '../repositories/domain/historialFechaFinCiclo';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface CicloEscolarServiceInterface {
  crearCiclo(ciclo: CicloEscolar, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerCiclos(): Promise<CicloEscolar[]>;
  obtenerTodosCiclos(): Promise<CicloEscolar[]>;
  obtenerCicloPorId(id: number): Promise<CicloEscolar | null>;
  actualizarCiclo(id: number, infoAutor: InfoAutorBitacora, ciclo: CicloEscolar, motivo?: string): Promise<void>;
  cerrarCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  reabrirCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  anularCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  obtenerHistorialFechaFin(id: number): Promise<HistorialFechaFinCiclo[]>;
}
