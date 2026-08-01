import { Materia } from '../repositories/domain/materia';

export interface MateriaServiceInterface {
  crearMateria(materia: Materia): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia): Promise<void>;
  activarMateria(id: number): Promise<void>;
  desactivarMateria(id: number): Promise<void>;
}
