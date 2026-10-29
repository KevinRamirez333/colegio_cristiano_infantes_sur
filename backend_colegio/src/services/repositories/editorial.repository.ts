import { Editorial } from './domain/editorial';
import { InfoAutorBitacora } from './domain/bitacora';

export interface EditorialRepository {
  crearEditorial(editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEditoriales(): Promise<Editorial[]>;
  obtenerEditorialPorId(id: number): Promise<Editorial | null>;
  obtenerEditorialPorNombre(nombre: string): Promise<Editorial | null>;
  actualizarEditorial(id: number, editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<void>;
  activarEditorial(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarEditorial(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
