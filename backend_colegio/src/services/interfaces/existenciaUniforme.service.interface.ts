import { ExistenciaUniforme } from '../repositories/domain/existenciaUniforme';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { TipoMovimientoExistencia } from '../repositories/domain/movimientoExistencia';

export interface ExistenciaUniformeServiceInterface {
  crearExistencia(existencia: ExistenciaUniforme, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerExistencias(): Promise<ExistenciaUniforme[]>;
  obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null>;
  registrarMovimiento(
    id: number,
    tipo: TipoMovimientoExistencia,
    cantidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void>;
  activarExistencia(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarExistencia(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
