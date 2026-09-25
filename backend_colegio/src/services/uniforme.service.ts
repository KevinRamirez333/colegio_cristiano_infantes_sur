import { UniformeServiceInterface } from './interfaces/uniforme.service.interface';
import { UniformeRepository } from './repositories/uniforme.repository';
import { Uniforme } from './repositories/domain/uniforme';
import { HistorialPrecioUniforme } from './repositories/domain/historialPrecioUniforme';

export class UniformeService implements UniformeServiceInterface {
  constructor(private uniformeRepository: UniformeRepository) {}

  async crearUniforme(uniforme: Uniforme): Promise<number> {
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
    let existencias = uniforme.existencias;
    if (existencias === undefined || existencias === null) {
      existencias = 0;
    } else if (!Number.isInteger(existencias) || existencias < 0) {
      throw new Error('Las existencias del uniforme deben ser un número entero mayor o igual a 0');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorNombre(nombre);
    if (uniformeExistente) {
      throw new Error('Ya existe un uniforme con ese nombre');
    }
    return await this.uniformeRepository.crearUniforme({ ...uniforme, nombre, existencias });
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
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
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
    let existencias = uniforme.existencias;
    if (existencias === undefined || existencias === null) {
      existencias = 0;
    } else if (!Number.isInteger(existencias) || existencias < 0) {
      throw new Error('Las existencias del uniforme deben ser un número entero mayor o igual a 0');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(id);
    if (!uniformeExistente) {
      throw new Error('Uniforme no encontrado');
    }
    const uniformeConMismoNombre = await this.uniformeRepository.obtenerUniformePorNombre(nombre);
    if (uniformeConMismoNombre && uniformeConMismoNombre.id_uniforme !== id) {
      throw new Error('Ya existe un uniforme con ese nombre');
    }
    await this.uniformeRepository.actualizarUniforme(id, { ...uniforme, nombre, existencias }, idUsuario, motivo, fechaModificacion);
  }
  async activarUniforme(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del uniforme es requerido');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(id);
    if (!uniformeExistente) {
      throw new Error('Uniforme no encontrado');
    }
    await this.uniformeRepository.activarUniforme(id);
  }
  async desactivarUniforme(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del uniforme es requerido');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(id);
    if (!uniformeExistente) {
      throw new Error('Uniforme no encontrado');
    }
    await this.uniformeRepository.desactivarUniforme(id);
  }
  async obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]> {
    if (!idUniforme) {
      throw new Error('El id del uniforme es requerido');
    }
    const uniformeExistente = await this.uniformeRepository.obtenerUniformePorId(idUniforme);
    if (!uniformeExistente) {
      throw new Error('Uniforme no encontrado');
    }
    return await this.uniformeRepository.obtenerHistorialPrecio(idUniforme);
  }
}
