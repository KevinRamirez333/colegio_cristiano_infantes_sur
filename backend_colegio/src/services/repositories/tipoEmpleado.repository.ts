import { TipoEmpleado } from './domain/tipoEmpleado';

export interface TipoEmpleadoRepository {
  crearTipoEmpleado(tipo: TipoEmpleado): Promise<number>;
  obtenerTiposEmpleado(): Promise<TipoEmpleado[]>;
  obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null>;
  actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void>;
  activarTipoEmpleado(id: number): Promise<void>;
  desactivarTipoEmpleado(id: number): Promise<void>;
}
