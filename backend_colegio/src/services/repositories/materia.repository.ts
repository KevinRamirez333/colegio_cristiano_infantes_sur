import { Materia } from './domain/materia';
import { GradoDeMateria } from './domain/gradoDeMateria';

// Fila para el reporte "Materias Disponibles": trae el grado y su nivel ya resueltos
// (JOIN con grados/nivel_educativo) porque el PDF se arma en el servidor y agrupa por
// grado, mismo criterio que FilaRecepcionParaReporte/FilaSuspensionParaReporte.
export interface FilaMateriaGradoReporte {
  id_grado: number;
  grado: string;
  nivel: string;
  materia: string;
}

export interface MateriaRepository {
  crearMateria(materia: Materia): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  obtenerMateriaPorNombre(nombre: string): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia): Promise<void>;
  activarMateria(id: number): Promise<void>;
  desactivarMateria(id: number): Promise<void>;
  obtenerGradosDeMateria(idMateria: number): Promise<GradoDeMateria[]>;
  obtenerMateriasParaReporte(idGrado: number | null): Promise<FilaMateriaGradoReporte[]>;
}
