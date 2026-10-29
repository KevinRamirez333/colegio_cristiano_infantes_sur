import { ExistenciaUniforme } from './domain/existenciaUniforme';
import { InfoAutorBitacora } from './domain/bitacora';

export interface ExistenciaUniformeRepository {
  crearExistencia(existencia: ExistenciaUniforme, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerExistencias(): Promise<ExistenciaUniforme[]>;
  obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null>;
  obtenerExistenciaPorUniformeYTalla(idUniforme: number, idTalla: number): Promise<ExistenciaUniforme | null>;
  // `motivo` es obligatorio solo si la cantidad cambia.
  actualizarExistencias(
    id: number,
    existencias: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  activarExistencia(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarExistencia(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  // true si algún pago de uniformes (vigente o anulado) vendió este uniforme en esta talla.
  existenciaTuvoVentas(id: number): Promise<boolean>;
}
