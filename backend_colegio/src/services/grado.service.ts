import { GradoServiceInterface } from './interfaces/grado.service.interface';
import { GradoRepository, GradoSelector } from './repositories/grado.repository';
import { Grado } from './repositories/domain/grado';
import { LibroDeGrado } from './repositories/domain/libroDeGrado';
import { MateriaDeGrado } from './repositories/domain/materiaDeGrado';

export class GradoService implements GradoServiceInterface {
  constructor(private gradoRepository: GradoRepository) {}

  async crearGrado(grado: Grado): Promise<number> {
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
      throw new Error('Ya existe un grado con ese nombre en este nivel educativo');
    }
    return await this.gradoRepository.crearGrado({ ...grado, nombre });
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
  async actualizarGrado(id: number, grado: Grado): Promise<void> {
    if (!id || !grado.id_nivel || !grado.nombre) {
      throw new Error('Faltan datos para actualizar el grado');
    }
    const nombre = grado.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el grado');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(id);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    const gradoConMismoNombre = await this.gradoRepository.obtenerGradoPorNombreYNivel(
      nombre,
      grado.id_nivel,
    );
    if (gradoConMismoNombre && gradoConMismoNombre.id_grado !== id) {
      throw new Error('Ya existe un grado con ese nombre en este nivel educativo');
    }
    await this.gradoRepository.actualizarGrado(id, { ...grado, nombre });
  }
  async activarGrado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(id);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    await this.gradoRepository.activarGrado(id);
  }
  async desactivarGrado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(id);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    await this.gradoRepository.desactivarGrado(id);
  }
  async obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]> {
    if (!idGrado) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    return await this.gradoRepository.obtenerLibrosDeGrado(idGrado);
  }
  async obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]> {
    if (!idGrado) {
      throw new Error('El id del grado es requerido');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    return await this.gradoRepository.obtenerMateriasDeGrado(idGrado);
  }
  async asignarMateriaAGrado(idGrado: number, idMateria: number): Promise<void> {
    if (!idGrado || !idMateria) {
      throw new Error('El id del grado y de la materia son requeridos');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    await this.gradoRepository.asignarMateriaAGrado(idGrado, idMateria);
  }
  async desactivarMateriaDeGrado(idGrado: number, idMateria: number): Promise<void> {
    if (!idGrado || !idMateria) {
      throw new Error('El id del grado y de la materia son requeridos');
    }
    const gradoExistente = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!gradoExistente) {
      throw new Error('Grado no encontrado');
    }
    await this.gradoRepository.desactivarMateriaDeGrado(idGrado, idMateria);
  }
}
