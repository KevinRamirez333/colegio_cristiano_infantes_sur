import { Materia } from './domain/materia';
import { GradoDeMateria } from './domain/gradoDeMateria';

export interface MateriaRepository {
  crearMateria(materia: Materia): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  obtenerMateriaPorNombre(nombre: string): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia): Promise<void>;
  activarMateria(id: number): Promise<void>;
  desactivarMateria(id: number): Promise<void>;
  obtenerGradosDeMateria(idMateria: number): Promise<GradoDeMateria[]>;
}
