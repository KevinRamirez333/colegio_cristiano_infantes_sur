import { Grado } from './domain/grado';
import { LibroDeGrado } from './domain/libroDeGrado';
import { MateriaDeGrado } from './domain/materiaDeGrado';

export interface GradoRepository {
  crearGrado(grado: Grado): Promise<number>;
  obtenerGrados(): Promise<Grado[]>;
  obtenerGradoPorId(id: number): Promise<Grado | null>;
  obtenerGradoPorNombreYNivel(nombre: string, id_nivel: number): Promise<Grado | null>;
  actualizarGrado(id: number, grado: Grado): Promise<void>;
  activarGrado(id: number): Promise<void>;
  desactivarGrado(id: number): Promise<void>;
  obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]>;
  obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]>;
  asignarMateriaAGrado(idGrado: number, idMateria: number): Promise<void>;
  desactivarMateriaDeGrado(idGrado: number, idMateria: number): Promise<void>;
}
