import { EditorialServiceInterface } from './interfaces/editorial.service.interface';
import { EditorialRepository } from './repositories/editorial.repository';
import { Editorial } from './repositories/domain/editorial';

const LONGITUD_MAXIMA_EDITORIAL = 100;

export class EditorialService implements EditorialServiceInterface {
  constructor(private editorialRepository: EditorialRepository) {}

  async crearEditorial(editorial: Editorial): Promise<number> {
    const nombre = (editorial.nombre ?? '').trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre de la editorial es requerido');
    }
    if (nombre.length > LONGITUD_MAXIMA_EDITORIAL) {
      throw new Error(`El nombre de la editorial no puede tener más de ${LONGITUD_MAXIMA_EDITORIAL} caracteres`);
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorNombre(nombre);
    if (editorialExistente) {
      throw new Error('Ya existe una editorial con ese nombre');
    }
    return await this.editorialRepository.crearEditorial({ ...editorial, nombre });
  }
  async obtenerEditoriales(): Promise<Editorial[]> {
    return await this.editorialRepository.obtenerEditoriales();
  }
  async obtenerEditorialPorId(id: number): Promise<Editorial | null> {
    if (!id) {
      throw new Error('El id de la editorial es requerido');
    }
    return await this.editorialRepository.obtenerEditorialPorId(id);
  }
  async actualizarEditorial(id: number, editorial: Editorial): Promise<void> {
    const nombre = (editorial.nombre ?? '').trim().toLowerCase();
    if (!id || !nombre) {
      throw new Error('Faltan datos para actualizar la editorial');
    }
    if (nombre.length > LONGITUD_MAXIMA_EDITORIAL) {
      throw new Error(`El nombre de la editorial no puede tener más de ${LONGITUD_MAXIMA_EDITORIAL} caracteres`);
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorId(id);
    if (!editorialExistente) {
      throw new Error('Editorial no encontrada');
    }
    const editorialConMismoNombre = await this.editorialRepository.obtenerEditorialPorNombre(nombre);
    if (editorialConMismoNombre && editorialConMismoNombre.id_editorial !== id) {
      throw new Error('Ya existe una editorial con ese nombre');
    }
    await this.editorialRepository.actualizarEditorial(id, { ...editorial, nombre });
  }
  async activarEditorial(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la editorial es requerido');
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorId(id);
    if (!editorialExistente) {
      throw new Error('Editorial no encontrada');
    }
    await this.editorialRepository.activarEditorial(id);
  }
  // Los libros que ya usan la editorial conservan su referencia; desactivarla solo la
  // oculta del selector al registrar o editar libros.
  async desactivarEditorial(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la editorial es requerido');
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorId(id);
    if (!editorialExistente) {
      throw new Error('Editorial no encontrada');
    }
    await this.editorialRepository.desactivarEditorial(id);
  }
}
