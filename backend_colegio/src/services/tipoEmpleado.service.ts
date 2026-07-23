import { TipoEmpleadoServiceInterface } from './interfaces/tipoEmpleado.service.interface';
import { TipoEmpleadoRepository } from './repositories/tipoEmpleado.repository';
import { TipoEmpleado } from './repositories/domain/tipoEmpleado';
import { CargoTipoEmpleado } from './repositories/domain/cargoTipoEmpleado';

export class TipoEmpleadoService implements TipoEmpleadoServiceInterface {
  constructor(private tipoEmpleadoRepository: TipoEmpleadoRepository) {}

  async crearTipoEmpleado(tipo: TipoEmpleado): Promise<number> {
    if (!tipo.nombre) {
      throw new Error('El nombre del tipo de empleado es requerido');
    }
    return await this.tipoEmpleadoRepository.crearTipoEmpleado(tipo);
  }
  async obtenerTiposEmpleado(): Promise<TipoEmpleado[]> {
    return await this.tipoEmpleadoRepository.obtenerTiposEmpleado();
  }
  async obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null> {
    if (!id) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    return await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
  }
  async actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void> {
    if (!id || !tipo.nombre) {
      throw new Error('Faltan datos para actualizar el tipo de empleado');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
    if (!tipoExistente) {
      throw new Error('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.actualizarTipoEmpleado(id, tipo);
  }
  async activarTipoEmpleado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
    if (!tipoExistente) {
      throw new Error('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.activarTipoEmpleado(id);
  }
  async desactivarTipoEmpleado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
    if (!tipoExistente) {
      throw new Error('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.desactivarTipoEmpleado(id);
  }
  async obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]> {
    if (!idTipo) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(idTipo);
    if (!tipoExistente) {
      throw new Error('Tipo de empleado no encontrado');
    }
    return await this.tipoEmpleadoRepository.obtenerCargosDeTipo(idTipo);
  }
  async asignarCargoATipo(idTipo: number, idCargo: number): Promise<void> {
    if (!idTipo || !idCargo) {
      throw new Error('El id del tipo de empleado y del cargo son requeridos');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(idTipo);
    if (!tipoExistente) {
      throw new Error('Tipo de empleado no encontrado');
    }
    // Un cargo solo puede pertenecer a un tipo de empleado a la vez: si ya está
    // vinculado activamente a otro tipo distinto, hay que desvincularlo ahí antes.
    const vinculoActivo = await this.tipoEmpleadoRepository.obtenerVinculoActivoDeCargo(idCargo);
    if (vinculoActivo && vinculoActivo.id_tipo !== idTipo) {
      throw new Error(
        `Este cargo ya está vinculado al tipo de empleado "${vinculoActivo.nombreTipo}". Desvincúlalo ahí primero.`,
      );
    }
    await this.tipoEmpleadoRepository.asignarCargoATipo(idTipo, idCargo);
  }
  async desactivarCargoDeTipo(idTipo: number, idCargo: number): Promise<void> {
    if (!idTipo || !idCargo) {
      throw new Error('El id del tipo de empleado y del cargo son requeridos');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(idTipo);
    if (!tipoExistente) {
      throw new Error('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.desactivarCargoDeTipo(idTipo, idCargo);
  }
}
