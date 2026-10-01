import { SeccionServiceInterface } from './interfaces/seccion.service.interface';
import { SeccionRepository, SeccionSelector } from './repositories/seccion.repository';
import { Seccion } from './repositories/domain/seccion';

export class SeccionService implements SeccionServiceInterface {
  constructor(private seccionRepository: SeccionRepository) {}

  async crearSeccion(seccion: Seccion): Promise<number> {
    if (!seccion.nombre) {
      throw new Error('El nombre de la sección es requerido');
    }
    const nombre = seccion.nombre.trim().toUpperCase();
    if (!nombre) {
      throw new Error('El nombre de la sección es requerido');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorNombre(nombre);
    if (seccionExistente) {
      throw new Error('Ya existe una sección con ese nombre');
    }
    return await this.seccionRepository.crearSeccion({ ...seccion, nombre });
  }
  async obtenerSecciones(): Promise<Seccion[]> {
    return await this.seccionRepository.obtenerSecciones();
  }
  async obtenerSeccionesSelector(): Promise<SeccionSelector[]> {
    return await this.seccionRepository.obtenerSeccionesSelector();
  }
  async obtenerSeccionPorId(id: number): Promise<Seccion | null> {
    if (!id) {
      throw new Error('El id de la sección es requerido');
    }
    return await this.seccionRepository.obtenerSeccionPorId(id);
  }
  async actualizarSeccion(id: number, seccion: Seccion): Promise<void> {
    if (!id || !seccion.nombre) {
      throw new Error('Faltan datos para actualizar la sección');
    }
    const nombre = seccion.nombre.trim().toUpperCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar la sección');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(id);
    if (!seccionExistente) {
      throw new Error('Sección no encontrada');
    }
    const seccionConMismoNombre = await this.seccionRepository.obtenerSeccionPorNombre(nombre);
    if (seccionConMismoNombre && seccionConMismoNombre.id_seccion !== id) {
      throw new Error('Ya existe una sección con ese nombre');
    }
    await this.seccionRepository.actualizarSeccion(id, { ...seccion, nombre });
  }
  async activarSeccion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la sección es requerido');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(id);
    if (!seccionExistente) {
      throw new Error('Sección no encontrada');
    }
    await this.seccionRepository.activarSeccion(id);
  }
  async desactivarSeccion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la sección es requerido');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(id);
    if (!seccionExistente) {
      throw new Error('Sección no encontrada');
    }
    await this.seccionRepository.desactivarSeccion(id);
  }
}
