import { EditorialServiceInterface } from './interfaces/editorial.service.interface';
import { EditorialRepository } from './repositories/editorial.repository';
import { Editorial } from './repositories/domain/editorial';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

const LONGITUD_MAXIMA_EDITORIAL = 100;

export class EditorialService implements EditorialServiceInterface {
  constructor(private editorialRepository: EditorialRepository) {}

  async crearEditorial(editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<number> {
    const nombre = (editorial.nombre ?? '').trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre de la editorial es requerido');
    }
    if (nombre.length > LONGITUD_MAXIMA_EDITORIAL) {
      throw new Error(`El nombre de la editorial no puede tener más de ${LONGITUD_MAXIMA_EDITORIAL} caracteres`);
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorNombre(nombre);
    if (editorialExistente) {
      throw new ErrorConflicto('Ya existe una editorial con ese nombre');
    }
    return await this.editorialRepository.crearEditorial({ ...editorial, nombre }, infoAutor);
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
  async actualizarEditorial(id: number, editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<void> {
    const nombre = (editorial.nombre ?? '').trim().toLowerCase();
    if (!id || !nombre) {
      throw new Error('Faltan datos para actualizar la editorial');
    }
    if (nombre.length > LONGITUD_MAXIMA_EDITORIAL) {
      throw new Error(`El nombre de la editorial no puede tener más de ${LONGITUD_MAXIMA_EDITORIAL} caracteres`);
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorId(id);
    if (!editorialExistente) {
      throw new ErrorNoEncontrado('Editorial no encontrada');
    }
    const editorialConMismoNombre = await this.editorialRepository.obtenerEditorialPorNombre(nombre);
    if (editorialConMismoNombre && editorialConMismoNombre.id_editorial !== id) {
      throw new ErrorConflicto('Ya existe una editorial con ese nombre');
    }
    await this.editorialRepository.actualizarEditorial(id, { ...editorial, nombre }, infoAutor);
  }
  async activarEditorial(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la editorial es requerido');
    }
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorId(id);
    if (!editorialExistente) {
      throw new ErrorNoEncontrado('Editorial no encontrada');
    }
    await this.editorialRepository.activarEditorial(id, infoAutor);
  }
  // Los libros que ya usan la editorial conservan su referencia; desactivarla solo la
  // oculta del selector al registrar o editar libros.
  async desactivarEditorial(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la editorial es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la editorial');
    const editorialExistente = await this.editorialRepository.obtenerEditorialPorId(id);
    if (!editorialExistente) {
      throw new ErrorNoEncontrado('Editorial no encontrada');
    }
    await this.editorialRepository.desactivarEditorial(id, infoAutor, motivoLimpio);
  }
}
