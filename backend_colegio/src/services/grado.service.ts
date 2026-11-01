import { GradoServiceInterface } from './interfaces/grado.service.interface';
import { GradoRepository, GradoSelector } from './repositories/grado.repository';
import { Grado } from './repositories/domain/grado';
import { LibroDeGrado } from './repositories/domain/libroDeGrado';
import { MateriaDeGrado } from './repositories/domain/materiaDeGrado';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class GradoService implements GradoServiceInterface {
  constructor(private gradoRepository: GradoRepository) {}

  async crearGrado(grado: Grado, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!grado.id_nivel || !grado.nombre) {
      throw new Error('El nivel educativo y el nombre del grado son requeridos');
    }
    const nombre = grado.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorNombreYNivel(
      nombre,
      grado.id_nivel,
    );
    if (gradoExistente) {
      throw new ErrorConflicto('Ya existe un grado con ese nombre en este nivel educativo');
    }
    return await this.gradoRepository.crearGrado({ ...grado, nombre }, infoAutor);
  }
  async obtenerGrados(): Promise<Grado[]> {
    return await this.gradoRepository.obtenerGrados();
  }
  async obtenerGradosSelector(): Promise<GradoSelector[]> {
    return await this.gradoRepository.obtenerGradosSelector();
  }
  async obtenerGradoPorId(id: number): Promise<Grado | null> {
    if (!id) {
      throw new Error('El id del grado es requerido');
    }
    return await this.gradoRepository.obtenerGradoPorId(id);
  }
  async actualizarGrado(id: number, grado: Grado, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !grado.id_nivel || !grado.nombre) {
      throw new Error('Faltan datos para actualizar el grado');
    }
    const nombre = grado.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el grado');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(id);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    const gradoConMismoNombre = await this.gradoRepository.obtenerGradoPorNombreYNivel(
      nombre,
      grado.id_nivel,
    );
    if (gradoConMismoNombre && gradoConMismoNombre.id_grado !== id) {
      throw new ErrorConflicto('Ya existe un grado con ese nombre en este nivel educativo');
    }
    await this.gradoRepository.actualizarGrado(id, { ...grado, nombre }, infoAutor);
  }
  async activarGrado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(id);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    await this.gradoRepository.activarGrado(id, infoAutor);
  }
  async desactivarGrado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del grado es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el grado');
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(id);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    await this.gradoRepository.desactivarGrado(id, infoAutor, motivoLimpio);
  }
  async obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]> {
    if (!idGrado) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    return await this.gradoRepository.obtenerLibrosDeGrado(idGrado);
  }
  async obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]> {
    if (!idGrado) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    return await this.gradoRepository.obtenerMateriasDeGrado(idGrado);
  }
  async asignarMateriaAGrado(idGrado: number, idMateria: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idGrado || !idMateria) {
      throw new Error('El id del grado y de la materia son requeridos');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    await this.gradoRepository.asignarMateriaAGrado(idGrado, idMateria, infoAutor);
  }
  async desactivarMateriaDeGrado(idGrado: number, idMateria: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idGrado || !idMateria) {
      throw new Error('El id del grado y de la materia son requeridos');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }
    await this.gradoRepository.desactivarMateriaDeGrado(idGrado, idMateria, infoAutor);
  }
}
