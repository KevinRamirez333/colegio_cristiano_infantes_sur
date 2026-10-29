import { Editorial } from '../repositories/domain/editorial';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface EditorialServiceInterface {
  crearEditorial(editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEditoriales(): Promise<Editorial[]>;
  obtenerEditorialPorId(id: number): Promise<Editorial | null>;
  actualizarEditorial(id: number, editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<void>;
  activarEditorial(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarEditorial(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
