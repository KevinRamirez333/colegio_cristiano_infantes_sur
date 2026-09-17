import { Materia } from '../repositories/domain/materia';
import { DatosReporteMateriasDisponibles } from './reportes/reportesAcademicos/reportesMateriasDisponibles/materiasDisponibles/datosReporteMateriasDisponibles';

export interface MateriaServiceInterface {
  crearMateria(materia: Materia): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia): Promise<void>;
  activarMateria(id: number): Promise<void>;
  desactivarMateria(id: number): Promise<void>;
  // idGrado null = todos los grados.
  generarDatosReporteMateriasDisponibles(idGrado: number | null): Promise<DatosReporteMateriasDisponibles>;
}
