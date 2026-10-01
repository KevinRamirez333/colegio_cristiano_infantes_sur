import { Grado } from '../repositories/domain/grado';
import { GradoSelector } from '../repositories/grado.repository';
import { LibroDeGrado } from '../repositories/domain/libroDeGrado';
import { MateriaDeGrado } from '../repositories/domain/materiaDeGrado';

export interface GradoServiceInterface {
  crearGrado(grado: Grado): Promise<number>;
  obtenerGrados(): Promise<Grado[]>;
  obtenerGradosSelector(): Promise<GradoSelector[]>;
  obtenerGradoPorId(id: number): Promise<Grado | null>;
  actualizarGrado(id: number, grado: Grado): Promise<void>;
  activarGrado(id: number): Promise<void>;
  desactivarGrado(id: number): Promise<void>;
  obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]>;
  obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]>;
  asignarMateriaAGrado(idGrado: number, idMateria: number): Promise<void>;
  desactivarMateriaDeGrado(idGrado: number, idMateria: number): Promise<void>;
}
