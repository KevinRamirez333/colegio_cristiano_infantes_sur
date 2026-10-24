import { Editorial } from '../repositories/domain/editorial';

export interface EditorialServiceInterface {
  crearEditorial(editorial: Editorial): Promise<number>;
  obtenerEditoriales(): Promise<Editorial[]>;
  obtenerEditorialPorId(id: number): Promise<Editorial | null>;
  actualizarEditorial(id: number, editorial: Editorial): Promise<void>;
  activarEditorial(id: number): Promise<void>;
  desactivarEditorial(id: number): Promise<void>;
}
