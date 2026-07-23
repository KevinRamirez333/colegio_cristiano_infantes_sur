import { Catedratico } from './domain/catedratico';

export interface CatedraticoRepository {
  obtenerCatedraticos(): Promise<Catedratico[]>;
  obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null>;
  marcarCatedratico(idEmpleado: number): Promise<void>;
  desmarcarCatedratico(idEmpleado: number): Promise<void>;
}
