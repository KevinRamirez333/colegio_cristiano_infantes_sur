import { ExistenciaUniforme } from './domain/existenciaUniforme';

export interface ExistenciaUniformeRepository {
  crearExistencia(existencia: ExistenciaUniforme): Promise<number>;
  obtenerExistencias(): Promise<ExistenciaUniforme[]>;
  obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null>;
  obtenerExistenciaPorUniformeYTalla(idUniforme: number, idTalla: number): Promise<ExistenciaUniforme | null>;
  actualizarExistencias(id: number, existencias: number): Promise<void>;
  activarExistencia(id: number): Promise<void>;
  desactivarExistencia(id: number): Promise<void>;
  // true si algún pago de uniformes (vigente o anulado) vendió este uniforme en esta talla.
  existenciaTuvoVentas(id: number): Promise<boolean>;
}
