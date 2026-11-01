import { TipoEmpleadoServiceInterface } from './interfaces/tipoEmpleado.service.interface';
import { TipoEmpleadoRepository } from './repositories/tipoEmpleado.repository';
import { TipoEmpleado } from './repositories/domain/tipoEmpleado';
import { CargoTipoEmpleado } from './repositories/domain/cargoTipoEmpleado';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class TipoEmpleadoService implements TipoEmpleadoServiceInterface {
  constructor(private tipoEmpleadoRepository: TipoEmpleadoRepository) {}

  async crearTipoEmpleado(tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!tipo.nombre) {
      throw new Error('El nombre del tipo de empleado es requerido');
    }
    return await this.tipoEmpleadoRepository.crearTipoEmpleado(tipo, infoAutor);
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
  async actualizarTipoEmpleado(id: number, tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !tipo.nombre) {
      throw new Error('Faltan datos para actualizar el tipo de empleado');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.actualizarTipoEmpleado(id, tipo, infoAutor);
  }
  async activarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.activarTipoEmpleado(id, infoAutor);
  }
  async desactivarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el tipo de empleado');
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(id);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.desactivarTipoEmpleado(id, infoAutor, motivoLimpio);
  }
  async obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]> {
    if (!idTipo) {
      throw new Error('El id del tipo de empleado es requerido');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(idTipo);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
    }
    return await this.tipoEmpleadoRepository.obtenerCargosDeTipo(idTipo);
  }
  async asignarCargoATipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idTipo || !idCargo) {
      throw new Error('El id del tipo de empleado y del cargo son requeridos');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(idTipo);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
    }
    // Un cargo solo puede pertenecer a un tipo de empleado a la vez: si ya está
    // vinculado activamente a otro tipo distinto, hay que desvincularlo ahí antes.
    const vinculoActivo = await this.tipoEmpleadoRepository.obtenerVinculoActivoDeCargo(idCargo);
    if (vinculoActivo && vinculoActivo.id_tipo !== idTipo) {
      throw new Error(
        `Este cargo ya está vinculado al tipo de empleado "${vinculoActivo.nombreTipo}". Desvincúlalo ahí primero.`,
      );
    }
    await this.tipoEmpleadoRepository.asignarCargoATipo(idTipo, idCargo, infoAutor);
  }
  async desactivarCargoDeTipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idTipo || !idCargo) {
      throw new Error('El id del tipo de empleado y del cargo son requeridos');
    }
    const tipoExistente = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(idTipo);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
    }
    await this.tipoEmpleadoRepository.desactivarCargoDeTipo(idTipo, idCargo, infoAutor);
  }
}
