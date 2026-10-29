import { ExistenciaUniforme } from '../repositories/domain/existenciaUniforme';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface ExistenciaUniformeServiceInterface {
  crearExistencia(existencia: ExistenciaUniforme, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerExistencias(): Promise<ExistenciaUniforme[]>;
  obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null>;
  // `motivo` es obligatorio solo si la cantidad cambia.
  actualizarExistencias(id: number, existencias: number, infoAutor: InfoAutorBitacora, motivo?: string): Promise<void>;
  activarExistencia(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarExistencia(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
