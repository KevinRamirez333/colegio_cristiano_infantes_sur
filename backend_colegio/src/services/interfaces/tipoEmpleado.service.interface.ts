import { TipoEmpleado } from '../repositories/domain/tipoEmpleado';
import { CargoTipoEmpleado } from '../repositories/domain/cargoTipoEmpleado';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface TipoEmpleadoServiceInterface {
  crearTipoEmpleado(tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTiposEmpleado(): Promise<TipoEmpleado[]>;
  obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null>;
  actualizarTipoEmpleado(id: number, tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]>;
  asignarCargoATipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarCargoDeTipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
}
