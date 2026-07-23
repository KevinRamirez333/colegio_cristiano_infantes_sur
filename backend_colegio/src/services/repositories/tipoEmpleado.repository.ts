import { TipoEmpleado } from './domain/tipoEmpleado';
import { CargoTipoEmpleado } from './domain/cargoTipoEmpleado';

export interface TipoEmpleadoRepository {
  crearTipoEmpleado(tipo: TipoEmpleado): Promise<number>;
  obtenerTiposEmpleado(): Promise<TipoEmpleado[]>;
  obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null>;
  actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void>;
  activarTipoEmpleado(id: number): Promise<void>;
  desactivarTipoEmpleado(id: number): Promise<void>;
  obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]>;
  asignarCargoATipo(idTipo: number, idCargo: number): Promise<void>;
  desactivarCargoDeTipo(idTipo: number, idCargo: number): Promise<void>;
  // Un cargo solo puede estar vinculado activamente a un tipo de empleado a la vez.
  // Devuelve el tipo donde está vinculado hoy (o null si no tiene ninguno).
  obtenerVinculoActivoDeCargo(idCargo: number): Promise<{ id_tipo: number; nombreTipo: string } | null>;
}
