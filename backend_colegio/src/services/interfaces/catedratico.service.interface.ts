import { Catedratico } from '../repositories/domain/catedratico';

export interface CatedraticoServiceInterface {
  obtenerCatedraticos(): Promise<Catedratico[]>;
  obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null>;
  marcarCatedratico(idEmpleado: number): Promise<void>;
  desmarcarCatedratico(idEmpleado: number): Promise<void>;
}
