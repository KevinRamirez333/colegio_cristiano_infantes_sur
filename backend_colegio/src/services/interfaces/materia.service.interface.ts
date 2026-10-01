import { Materia } from '../repositories/domain/materia';
import { MateriaSelector } from '../repositories/materia.repository';
import { DatosReporteMateriasDisponibles } from './reportes/reportesAcademicos/reportesMateriasDisponibles/materiasDisponibles/datosReporteMateriasDisponibles';

export interface MateriaServiceInterface {
  crearMateria(materia: Materia): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriasSelector(): Promise<MateriaSelector[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia): Promise<void>;
  activarMateria(id: number): Promise<void>;
  desactivarMateria(id: number): Promise<void>;
  // idGrado null = todos los grados.
  generarDatosReporteMateriasDisponibles(idGrado: number | null): Promise<DatosReporteMateriasDisponibles>;
}
