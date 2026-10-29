import { Grado } from '../repositories/domain/grado';
import { GradoSelector } from '../repositories/grado.repository';
import { LibroDeGrado } from '../repositories/domain/libroDeGrado';
import { MateriaDeGrado } from '../repositories/domain/materiaDeGrado';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface GradoServiceInterface {
  crearGrado(grado: Grado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerGrados(): Promise<Grado[]>;
  obtenerGradosSelector(): Promise<GradoSelector[]>;
  obtenerGradoPorId(id: number): Promise<Grado | null>;
  actualizarGrado(id: number, grado: Grado, infoAutor: InfoAutorBitacora): Promise<void>;
  activarGrado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarGrado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]>;
  obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]>;
  asignarMateriaAGrado(idGrado: number, idMateria: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarMateriaDeGrado(idGrado: number, idMateria: number, infoAutor: InfoAutorBitacora): Promise<void>;
}
