import { TipoEmpleado } from './domain/tipoEmpleado';
import { CargoTipoEmpleado } from './domain/cargoTipoEmpleado';
import { InfoAutorBitacora } from './domain/bitacora';

export interface TipoEmpleadoRepository {
  crearTipoEmpleado(tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTiposEmpleado(): Promise<TipoEmpleado[]>;
  obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null>;
  actualizarTipoEmpleado(id: number, tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]>;
  asignarCargoATipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarCargoDeTipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
  // Un cargo solo puede estar vinculado activamente a un tipo de empleado a la vez.
  // Devuelve el tipo donde está vinculado hoy (o null si no tiene ninguno).
  obtenerVinculoActivoDeCargo(idCargo: number): Promise<{ id_tipo: number; nombreTipo: string } | null>;
}
