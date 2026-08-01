import { MateriaServiceInterface } from './interfaces/materia.service.interface';
import { MateriaRepository } from './repositories/materia.repository';
import { Materia } from './repositories/domain/materia';

export class MateriaService implements MateriaServiceInterface {
  constructor(private materiaRepository: MateriaRepository) {}

  async crearMateria(materia: Materia): Promise<number> {
    if (!materia.nombre) {
      throw new Error('El nombre de la materia es requerido');
    }
    const nombre = materia.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre de la materia es requerido');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorNombre(nombre);
    if (materiaExistente) {
      throw new Error('Ya existe una materia con ese nombre');
    }
    return await this.materiaRepository.crearMateria({ ...materia, nombre });
  }
  async obtenerMaterias(): Promise<Materia[]> {
    return await this.materiaRepository.obtenerMaterias();
  }
  async obtenerMateriaPorId(id: number): Promise<Materia | null> {
    if (!id) {
      throw new Error('El id de la materia es requerido');
    }
    return await this.materiaRepository.obtenerMateriaPorId(id);
  }
  async actualizarMateria(id: number, materia: Materia): Promise<void> {
    if (!id || !materia.nombre) {
      throw new Error('Faltan datos para actualizar la materia');
    }
    const nombre = materia.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar la materia');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorId(id);
    if (!materiaExistente) {
      throw new Error('Materia no encontrada');
    }
    const materiaConMismoNombre = await this.materiaRepository.obtenerMateriaPorNombre(nombre);
    if (materiaConMismoNombre && materiaConMismoNombre.id_materia !== id) {
      throw new Error('Ya existe una materia con ese nombre');
    }
    await this.materiaRepository.actualizarMateria(id, { ...materia, nombre });
  }
  async activarMateria(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la materia es requerido');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorId(id);
    if (!materiaExistente) {
      throw new Error('Materia no encontrada');
    }
    await this.materiaRepository.activarMateria(id);
  }
  async desactivarMateria(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la materia es requerido');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorId(id);
    if (!materiaExistente) {
      throw new Error('Materia no encontrada');
    }
    await this.materiaRepository.desactivarMateria(id);
  }
}
