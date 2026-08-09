import { NivelEducativoServiceInterface } from './interfaces/nivelEducativo.service.interface';
import { NivelEducativoRepository } from './repositories/nivelEducativo.repository';
import { NivelEducativo } from './repositories/domain/nivelEducativo';

export class NivelEducativoService implements NivelEducativoServiceInterface {
  constructor(private nivelEducativoRepository: NivelEducativoRepository) {}

  async crearNivel(nivel: NivelEducativo): Promise<number> {
    if (!nivel.nombre || nivel.monto_mensual === undefined || nivel.monto_mensual === null) {
      throw new Error('El nombre y el monto mensual del nivel educativo son requeridos');
    }
    const nombre = nivel.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del nivel educativo es requerido');
    }
    const nivelExistente = await this.nivelEducativoRepository.obtenerNivelPorNombre(nombre);
    if (nivelExistente) {
      throw new Error('Ya existe un nivel educativo con ese nombre');
    }
    return await this.nivelEducativoRepository.crearNivel({ ...nivel, nombre });
  }
  async obtenerNiveles(): Promise<NivelEducativo[]> {
    return await this.nivelEducativoRepository.obtenerNiveles();
  }
  async obtenerNivelPorId(id: number): Promise<NivelEducativo | null> {
    if (!id) {
      throw new Error('El id del nivel educativo es requerido');
    }
    return await this.nivelEducativoRepository.obtenerNivelPorId(id);
  }
  async actualizarNivel(id: number, nivel: NivelEducativo): Promise<void> {
    if (!id || !nivel.nombre || nivel.monto_mensual === undefined || nivel.monto_mensual === null) {
      throw new Error('Faltan datos para actualizar el nivel educativo');
    }
    const nombre = nivel.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el nivel educativo');
    }
    const nivelExistente = await this.nivelEducativoRepository.obtenerNivelPorId(id);
    if (!nivelExistente) {
      throw new Error('Nivel educativo no encontrado');
    }
    const nivelConMismoNombre = await this.nivelEducativoRepository.obtenerNivelPorNombre(nombre);
    if (nivelConMismoNombre && nivelConMismoNombre.id_nivel !== id) {
      throw new Error('Ya existe un nivel educativo con ese nombre');
    }
    await this.nivelEducativoRepository.actualizarNivel(id, { ...nivel, nombre });
  }
  async activarNivel(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del nivel educativo es requerido');
    }
    const nivelExistente = await this.nivelEducativoRepository.obtenerNivelPorId(id);
    if (!nivelExistente) {
      throw new Error('Nivel educativo no encontrado');
    }
    await this.nivelEducativoRepository.activarNivel(id);
  }
  async desactivarNivel(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del nivel educativo es requerido');
    }
    const nivelExistente = await this.nivelEducativoRepository.obtenerNivelPorId(id);
    if (!nivelExistente) {
      throw new Error('Nivel educativo no encontrado');
    }
    await this.nivelEducativoRepository.desactivarNivel(id);
  }
}
