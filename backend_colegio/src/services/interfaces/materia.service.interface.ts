import { Materia } from '../repositories/domain/materia';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { MateriaSelector } from '../repositories/materia.repository';
import { DatosReporteMateriasDisponibles } from './reportes/reportesAcademicos/reportesMateriasDisponibles/materiasDisponibles/datosReporteMateriasDisponibles';

export interface MateriaServiceInterface {
  crearMateria(materia: Materia, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriasSelector(): Promise<MateriaSelector[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia, infoAutor: InfoAutorBitacora): Promise<void>;
  activarMateria(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarMateria(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  // idGrado null = todos los grados.
  generarDatosReporteMateriasDisponibles(idGrado: number | null): Promise<DatosReporteMateriasDisponibles>;
}
