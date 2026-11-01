import { GradoSeccionServiceInterface } from './interfaces/gradoSeccion.service.interface';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { GradoRepository } from './repositories/grado.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { InscripcionRepository } from './repositories/inscripcion.repository';
import { Inscripcion } from './repositories/domain/inscripcion';
import { GradoSeccion } from './repositories/domain/gradoSeccion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class GradoSeccionService implements GradoSeccionServiceInterface {
  constructor(
    private gradoSeccionRepository: GradoSeccionRepository,
    private gradoRepository: GradoRepository,
    private seccionRepository: SeccionRepository,
    private inscripcionRepository: InscripcionRepository,
  ) {}

  async crear(gradoSeccion: GradoSeccion, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!gradoSeccion.id_grado || !gradoSeccion.id_seccion || !gradoSeccion.id_ciclo || !gradoSeccion.capacidad) {
      throw new Error('El grado, la sección, el ciclo y la capacidad son requeridos');
    }
    if (gradoSeccion.capacidad <= 0) {
      throw new Error('La capacidad debe ser mayor a 0');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(gradoSeccion.id_grado);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    const seccionExistente = await this.seccionRepository.obtenerSeccionPorId(gradoSeccion.id_seccion);
    if (!seccionExistente) {
      throw new ErrorNoEncontrado('Sección no encontrada');
    }
    const yaExiste = await this.gradoSeccionRepository.obtenerPorGradoSeccionYCiclo(
      gradoSeccion.id_grado,
      gradoSeccion.id_seccion,
      gradoSeccion.id_ciclo,
    );
    if (yaExiste) {
      throw new ErrorConflicto('Ya existe esa sección para este grado en este ciclo');
    }
    return await this.gradoSeccionRepository.crear(gradoSeccion, infoAutor);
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

  async obtenerAlumnosDeSeccion(id: number): Promise<Inscripcion[]> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Registro no encontrado');
    }
    return await this.inscripcionRepository.obtenerInscripcionesDeGradoSeccion(id);
  }

  async actualizarCapacidad(
    id: number,
    capacidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    if (!capacidad || capacidad <= 0) {
      throw new Error('La capacidad debe ser mayor a 0');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para cambiar la capacidad');
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Registro no encontrado');
    }
    await this.gradoSeccionRepository.actualizarCapacidad(id, capacidad, infoAutor, motivoLimpio);
  }

  async activar(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Registro no encontrado');
    }
    await this.gradoSeccionRepository.activar(id, infoAutor);
  }

  async desactivar(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la sección');
    const existente = await this.gradoSeccionRepository.obtenerPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Registro no encontrado');
    }
    await this.gradoSeccionRepository.desactivar(id, infoAutor, motivoLimpio);
  }
}
