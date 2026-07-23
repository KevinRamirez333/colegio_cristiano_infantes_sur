import { TipoEmpleado } from '../repositories/domain/tipoEmpleado';
import { CargoTipoEmpleado } from '../repositories/domain/cargoTipoEmpleado';

export interface TipoEmpleadoServiceInterface {
  crearTipoEmpleado(tipo: TipoEmpleado): Promise<number>;
  obtenerTiposEmpleado(): Promise<TipoEmpleado[]>;
  obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null>;
  actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void>;
  activarTipoEmpleado(id: number): Promise<void>;
  desactivarTipoEmpleado(id: number): Promise<void>;
  obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]>;
  asignarCargoATipo(idTipo: number, idCargo: number): Promise<void>;
  desactivarCargoDeTipo(idTipo: number, idCargo: number): Promise<void>;
}
