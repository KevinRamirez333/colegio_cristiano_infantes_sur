import { CatedraticoServiceInterface } from './interfaces/catedratico.service.interface';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { Catedratico } from './repositories/domain/catedratico';

export class CatedraticoService implements CatedraticoServiceInterface {
  constructor(
    private catedraticoRepository: CatedraticoRepository,
    private empleadoRepository: EmpleadoRepository,
  ) {}

  async obtenerCatedraticos(): Promise<Catedratico[]> {
    return await this.catedraticoRepository.obtenerCatedraticos();
  }
  async obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    return await this.catedraticoRepository.obtenerCatedraticoPorEmpleado(idEmpleado);
  }
  async marcarCatedratico(idEmpleado: number): Promise<void> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(idEmpleado);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.catedraticoRepository.marcarCatedratico(idEmpleado);
  }
  async desmarcarCatedratico(idEmpleado: number): Promise<void> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(idEmpleado);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.catedraticoRepository.desmarcarCatedratico(idEmpleado);
  }
}
