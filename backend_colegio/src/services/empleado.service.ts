import { EmpleadoServiceInterface } from './interfaces/empleado.service.interface';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { Empleado } from './repositories/domain/empleado';

export class EmpleadoService implements EmpleadoServiceInterface {
  constructor(private empleadoRepository: EmpleadoRepository) {}

  async crearEmpleado(empleado: Empleado): Promise<number> {
    if (!empleado.id_tipo || !empleado.id_cargo || !empleado.nombre || !empleado.apellido) {
      throw new Error('Faltan datos para crear el empleado');
    }
    return await this.empleadoRepository.crearEmpleado(empleado);
  }
  async obtenerEmpleados(): Promise<Empleado[]> {
    return await this.empleadoRepository.obtenerEmpleados();
  }
  async obtenerEmpleadoPorId(id: number): Promise<Empleado | null> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    return await this.empleadoRepository.obtenerEmpleadoPorId(id);
  }
  async desactivarEmpleado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.empleadoRepository.desactivarEmpleado(id);
  }
  async activarEmpleado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.empleadoRepository.activarEmpleado(id);
  }
  async actualizarEmpleado(id: number, empleado: Empleado): Promise<void> {
    if (!id || !empleado.id_tipo || !empleado.id_cargo || !empleado.nombre || !empleado.apellido) {
      throw new Error('Faltan datos para actualizar el empleado');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.empleadoRepository.actualizarEmpleado(id, empleado);
  }
}
