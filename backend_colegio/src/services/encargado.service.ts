import { EncargadoServiceInterface } from './interfaces/encargado.service.interface';
import { EncargadoRepository } from './repositories/encargado.repository';
import { Encargado } from './repositories/domain/encargado';
import { AlumnoDeEncargado } from './repositories/domain/alumnoDeEncargado';

export class EncargadoService implements EncargadoServiceInterface {
  constructor(private encargadoRepository: EncargadoRepository) {}

  async crearEncargado(encargado: Encargado): Promise<number> {
    if (!encargado.nombre || !encargado.apellido) {
      throw new Error('El nombre y el apellido del encargado son requeridos');
    }
    if (encargado.telefono) {
      if (!/^\d{8}$/.test(encargado.telefono)) {
        throw new Error('El teléfono debe tener 8 dígitos numéricos.');
      }
    } else {
      encargado.telefono = null;
    }
    return await this.encargadoRepository.crearEncargado(encargado);
  }
  async obtenerEncargados(): Promise<Encargado[]> {
    return await this.encargadoRepository.obtenerEncargados();
  }
  async obtenerEncargadoPorId(id: number): Promise<Encargado | null> {
    if (!id) {
      throw new Error('El id del encargado es requerido');
    }
    return await this.encargadoRepository.obtenerEncargadoPorId(id);
  }
  async actualizarEncargado(id: number, encargado: Encargado): Promise<void> {
    if (!id || !encargado.nombre || !encargado.apellido) {
      throw new Error('Faltan datos para actualizar el encargado');
    }
    if (encargado.telefono) {
      if (!/^\d{8}$/.test(encargado.telefono)) {
        throw new Error('El teléfono debe tener 8 dígitos numéricos.');
      }
    } else {
      encargado.telefono = null;
    }
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(id);
    if (!encargadoExistente) {
      throw new Error('Encargado no encontrado');
    }
    await this.encargadoRepository.actualizarEncargado(id, encargado);
  }
  async activarEncargado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del encargado es requerido');
    }
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(id);
    if (!encargadoExistente) {
      throw new Error('Encargado no encontrado');
    }
    await this.encargadoRepository.activarEncargado(id);
  }
  async desactivarEncargado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del encargado es requerido');
    }
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(id);
    if (!encargadoExistente) {
      throw new Error('Encargado no encontrado');
    }
    await this.encargadoRepository.desactivarEncargado(id);
  }
  async obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]> {
    if (!idEncargado) {
      throw new Error('El id del encargado es requerido');
    }
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(idEncargado);
    if (!encargadoExistente) {
      throw new Error('Encargado no encontrado');
    }
    return await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
  }
}
