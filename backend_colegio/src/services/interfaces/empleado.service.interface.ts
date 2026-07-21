import { Empleado } from '../repositories/domain/empleado';

export interface EmpleadoServiceInterface {
  crearEmpleado(empleado: Empleado): Promise<number>;
  obtenerEmpleados(): Promise<Empleado[]>;
  obtenerEmpleadoPorId(id: number): Promise<Empleado | null>;
  desactivarEmpleado(id: number): Promise<void>;
  activarEmpleado(id: number): Promise<void>;
  actualizarEmpleado(id: number, empleado: Empleado): Promise<void>;
}
