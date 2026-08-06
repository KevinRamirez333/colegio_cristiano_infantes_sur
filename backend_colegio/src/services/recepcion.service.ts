import { RecepcionServiceInterface } from './interfaces/recepcion.service.interface';
import { RecepcionRepository } from './repositories/recepcion.repository';
import { RecepcionSemanal } from './repositories/domain/recepcionSemanal';
import { DetalleRecepcion } from './repositories/domain/detalleRecepcion';

export class RecepcionService implements RecepcionServiceInterface {
  constructor(private recepcionRepository: RecepcionRepository) {}

  async crearRecepcion(recepcion: RecepcionSemanal): Promise<number> {
    if (!recepcion.id_ciclo || !recepcion.semana_inicio || !recepcion.semana_fin) {
      throw new Error('Faltan datos para crear la semana de recepcion');
    }
    if (new Date(recepcion.semana_fin) <= new Date(recepcion.semana_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    return await this.recepcionRepository.crearRecepcion(recepcion);
  }
  async obtenerRecepciones(): Promise<RecepcionSemanal[]> {
    return await this.recepcionRepository.obtenerRecepciones();
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null> {
    if (!id) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    return await this.recepcionRepository.obtenerRecepcionPorId(id);
  }
  async actualizarRecepcion(id: number, recepcion: RecepcionSemanal): Promise<void> {
    if (!id || !recepcion.id_ciclo || !recepcion.semana_inicio || !recepcion.semana_fin) {
      throw new Error('Faltan datos para actualizar la semana de recepcion');
    }
    if (new Date(recepcion.semana_fin) <= new Date(recepcion.semana_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Semana de recepcion no encontrada');
    }
    await this.recepcionRepository.actualizarRecepcion(id, recepcion);
  }
  async activarRecepcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Semana de recepcion no encontrada');
    }
    await this.recepcionRepository.activarRecepcion(id);
  }
  async anularRecepcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Semana de recepcion no encontrada');
    }
    await this.recepcionRepository.anularRecepcion(id);
  }
  async obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]> {
    if (!idRecepcion) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(idRecepcion);
    if (!recepcionExistente) {
      throw new Error('Semana de recepcion no encontrada');
    }
    return await this.recepcionRepository.obtenerCatedraticosDeRecepcion(idRecepcion);
  }
  async asignarCatedraticoARecepcion(
    idRecepcion: number,
    idEmpleado: number,
    turno: string,
  ): Promise<void> {
    if (!idRecepcion || !idEmpleado) {
      throw new Error('El id de la semana de recepcion y del empleado son requeridos');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(idRecepcion);
    if (!recepcionExistente) {
      throw new Error('Semana de recepcion no encontrada');
    }
    await this.recepcionRepository.asignarCatedraticoARecepcion(idRecepcion, idEmpleado, turno || 'ambos');
  }
  async desvincularCatedraticoDeRecepcion(idRecepcion: number, idEmpleado: number): Promise<void> {
    if (!idRecepcion || !idEmpleado) {
      throw new Error('El id de la semana de recepcion y del empleado son requeridos');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(idRecepcion);
    if (!recepcionExistente) {
      throw new Error('Semana de recepcion no encontrada');
    }
    await this.recepcionRepository.desvincularCatedraticoDeRecepcion(idRecepcion, idEmpleado);
  }
}
