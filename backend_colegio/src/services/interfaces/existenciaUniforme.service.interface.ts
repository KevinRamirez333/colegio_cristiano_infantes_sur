import { ExistenciaUniforme } from '../repositories/domain/existenciaUniforme';

export interface ExistenciaUniformeServiceInterface {
  crearExistencia(existencia: ExistenciaUniforme): Promise<number>;
  obtenerExistencias(): Promise<ExistenciaUniforme[]>;
  obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null>;
  actualizarExistencias(id: number, existencias: number): Promise<void>;
  activarExistencia(id: number): Promise<void>;
  desactivarExistencia(id: number): Promise<void>;
}
