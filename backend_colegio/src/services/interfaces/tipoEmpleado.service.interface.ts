import { TipoEmpleado } from '../repositories/domain/tipoEmpleado';

export interface TipoEmpleadoServiceInterface {
  crearTipoEmpleado(tipo: TipoEmpleado): Promise<number>;
  obtenerTiposEmpleado(): Promise<TipoEmpleado[]>;
  obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null>;
  actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void>;
  activarTipoEmpleado(id: number): Promise<void>;
  desactivarTipoEmpleado(id: number): Promise<void>;
}
