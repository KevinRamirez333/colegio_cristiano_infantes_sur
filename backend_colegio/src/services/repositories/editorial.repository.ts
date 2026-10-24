import { Editorial } from './domain/editorial';

export interface EditorialRepository {
  crearEditorial(editorial: Editorial): Promise<number>;
  obtenerEditoriales(): Promise<Editorial[]>;
  obtenerEditorialPorId(id: number): Promise<Editorial | null>;
  obtenerEditorialPorNombre(nombre: string): Promise<Editorial | null>;
  actualizarEditorial(id: number, editorial: Editorial): Promise<void>;
  activarEditorial(id: number): Promise<void>;
  desactivarEditorial(id: number): Promise<void>;
}
