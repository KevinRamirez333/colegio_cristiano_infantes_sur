import { SeccionServiceInterface } from './interfaces/seccion.service.interface';
import { SeccionRepository, SeccionSelector } from './repositories/seccion.repository';
import { Seccion } from './repositories/domain/seccion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class SeccionService implements SeccionServiceInterface {
  constructor(private seccionRepository: SeccionRepository) {}

  async crearSeccion(seccion: Seccion, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!seccion.nombre) {
      throw new Error('El nombre de la sección es requerido');
    }
    const nombre = seccion.nombre.trim().toUpperCase();
    if (!nombre) {
      throw new Error('El nombre de la sección es requerido');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorNombre(nombre);
    if (seccionExistente) {
      throw new ErrorConflicto('Ya existe una sección con ese nombre');
    }
    return await this.seccionRepository.crearSeccion({ ...seccion, nombre }, infoAutor);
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
  async actualizarSeccion(id: number, seccion: Seccion, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !seccion.nombre) {
      throw new Error('Faltan datos para actualizar la sección');
    }
    const nombre = seccion.nombre.trim().toUpperCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar la sección');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(id);
    if (!seccionExistente) {
      throw new ErrorNoEncontrado('Sección no encontrada');
    }
    const seccionConMismoNombre = await this.seccionRepository.obtenerSeccionPorNombre(nombre);
    if (seccionConMismoNombre && seccionConMismoNombre.id_seccion !== id) {
      throw new ErrorConflicto('Ya existe una sección con ese nombre');
    }
    await this.seccionRepository.actualizarSeccion(id, { ...seccion, nombre }, infoAutor);
  }
  async activarSeccion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la sección es requerido');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(id);
    if (!seccionExistente) {
      throw new ErrorNoEncontrado('Sección no encontrada');
    }
    await this.seccionRepository.activarSeccion(id, infoAutor);
  }
  async desactivarSeccion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la sección es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la sección');
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(id);
    if (!seccionExistente) {
      throw new ErrorNoEncontrado('Sección no encontrada');
    }
    await this.seccionRepository.desactivarSeccion(id, infoAutor, motivoLimpio);
  }
}
