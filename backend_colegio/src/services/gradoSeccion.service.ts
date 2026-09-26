import { GradoSeccionServiceInterface } from './interfaces/gradoSeccion.service.interface';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { GradoRepository } from './repositories/grado.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { GradoSeccion } from './repositories/domain/gradoSeccion';

export class GradoSeccionService implements GradoSeccionServiceInterface {
  constructor(
    private gradoSeccionRepository: GradoSeccionRepository,
    private gradoRepository: GradoRepository,
    private seccionRepository: SeccionRepository,
  ) {}

  async crear(gradoSeccion: GradoSeccion): Promise<number> {
    if (!gradoSeccion.id_grado || !gradoSeccion.id_seccion || !gradoSeccion.id_ciclo || !gradoSeccion.capacidad) {
      throw new Error('El grado, la sección, el ciclo y la capacidad son requeridos');
    }
    if (gradoSeccion.capacidad <= 0) {
      throw new Error('La capacidad debe ser mayor a 0');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(gradoSeccion.id_grado);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(gradoSeccion.id_seccion);
    if (!seccionExistente) {
      throw new Error('Sección no encontrada');
    }
    const yaExiste = await this.gradoSeccionRepository.obtenerPorGradoSeccionYCiclo(
      gradoSeccion.id_grado,
      gradoSeccion.id_seccion,
      gradoSeccion.id_ciclo,
    );
    if (yaExiste) {
      throw new Error('Ya existe esa sección para este grado en este ciclo');
    }
    return await this.gradoSeccionRepository.crear(gradoSeccion);
  }

  async obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]> {
    if (!idCiclo) {
      throw new Error('El ciclo es requerido');
    }
    return await this.gradoSeccionRepository.obtenerPorCiclo(idCiclo);
  }

  async obtenerPorId(id: number): Promise<GradoSeccion | null> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    return await this.gradoSeccionRepository.obtenerPorId(id);
  }

  async actualizarCapacidad(id: number, capacidad: number): Promise<void> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    if (!capacidad || capacidad <= 0) {
      throw new Error('La capacidad debe ser mayor a 0');
    }
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new Error('Registro no encontrado');
    }
    await this.gradoSeccionRepository.actualizarCapacidad(id, capacidad);
  }

  async activar(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new Error('Registro no encontrado');
    }
    await this.gradoSeccionRepository.activar(id);
  }

  async desactivar(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new Error('Registro no encontrado');
    }
    await this.gradoSeccionRepository.desactivar(id);
  }
}
