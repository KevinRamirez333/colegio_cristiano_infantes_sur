import { Encargado } from '../repositories/domain/encargado';
import { AlumnoDeEncargado } from '../repositories/domain/alumnoDeEncargado';

export interface EncargadoServiceInterface {
  crearEncargado(encargado: Encargado): Promise<number>;
  obtenerEncargados(): Promise<Encargado[]>;
  obtenerEncargadoPorId(id: number): Promise<Encargado | null>;
  actualizarEncargado(id: number, encargado: Encargado): Promise<void>;
  activarEncargado(id: number): Promise<void>;
  desactivarEncargado(id: number): Promise<void>;
  obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]>;
}
