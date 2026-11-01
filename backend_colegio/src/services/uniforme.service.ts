import { UniformeServiceInterface } from './interfaces/uniforme.service.interface';
import { UniformeRepository } from './repositories/uniforme.repository';
import { Uniforme } from './repositories/domain/uniforme';
import { HistorialPrecioUniforme } from './repositories/domain/historialPrecioUniforme';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class UniformeService implements UniformeServiceInterface {
  constructor(private uniformeRepository: UniformeRepository) {}

  async crearUniforme(uniforme: Uniforme, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!uniforme.nombre) {
      throw new Error('El nombre del uniforme es requerido');
    }
    const nombre = uniforme.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del uniforme es requerido');
    }
    if (uniforme.monto === undefined || uniforme.monto === null) {
      throw new Error('El monto del uniforme es requerido');
    }
    if (isNaN(uniforme.monto) || uniforme.monto < 0) {
      throw new Error('El monto del uniforme debe ser mayor o igual a 0');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorNombre(nombre);
    if (uniformeExistente) {
      throw new ErrorConflicto('Ya existe un uniforme con ese nombre');
    }
    return await this.uniformeRepository.crearUniforme({ ...uniforme, nombre }, infoAutor);
  }
  async obtenerUniformes(): Promise<Uniforme[]> {
    return await this.uniformeRepository.obtenerUniformes();
  }
  async obtenerUniformePorId(id: number): Promise<Uniforme | null> {
    if (!id) {
      throw new Error('El id del uniforme es requerido');
    }
    return await this.uniformeRepository.obtenerUniformePorId(id);
  }
  async actualizarUniforme(
    id: number,
    uniforme: Uniforme,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    if (!id || !uniforme.nombre) {
      throw new Error('Faltan datos para actualizar el uniforme');
    }
    const nombre = uniforme.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el uniforme');
    }
    if (uniforme.monto === undefined || uniforme.monto === null) {
      throw new Error('El monto del uniforme es requerido');
    }
    if (isNaN(uniforme.monto) || uniforme.monto < 0) {
      throw new Error('El monto del uniforme debe ser mayor o igual a 0');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(id);
    if (!uniformeExistente) {
      throw new ErrorNoEncontrado('Uniforme no encontrado');
    }
    const uniformeConMismoNombre = await this.uniformeRepository.obtenerUniformePorNombre(nombre);
    if (uniformeConMismoNombre && uniformeConMismoNombre.id_uniforme !== id) {
      throw new ErrorConflicto('Ya existe un uniforme con ese nombre');
    }
    await this.uniformeRepository.actualizarUniforme(id, { ...uniforme, nombre }, infoAutor, motivo);
  }
  async activarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del uniforme es requerido');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(id);
    if (!uniformeExistente) {
      throw new ErrorNoEncontrado('Uniforme no encontrado');
    }
    await this.uniformeRepository.activarUniforme(id, infoAutor);
  }
  async desactivarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del uniforme es requerido');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(id);
    if (!uniformeExistente) {
      throw new ErrorNoEncontrado('Uniforme no encontrado');
    }
    await this.uniformeRepository.desactivarUniforme(id, infoAutor);
  }
  async obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]> {
    if (!idUniforme) {
      throw new Error('El id del uniforme es requerido');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(idUniforme);
    if (!uniformeExistente) {
      throw new ErrorNoEncontrado('Uniforme no encontrado');
    }
    return await this.uniformeRepository.obtenerHistorialPrecio(idUniforme);
  }
}
