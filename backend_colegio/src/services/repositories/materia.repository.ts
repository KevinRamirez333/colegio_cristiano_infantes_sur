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

// Fila para el selector de materias (/materias/selector): solo lo mínimo que necesitan
// los buscadores de asignaciones-docente y la vinculación materia-grado. Ya viene
// filtrado solo a materias activas, por eso no trae el campo estado.
export interface MateriaSelector {
  id_materia: number;
  nombre: string;
}

export interface MateriaRepository {
  crearMateria(materia: Materia): Promise<number>;
  obtenerMaterias(): Promise<Materia[]>;
  obtenerMateriasSelector(): Promise<MateriaSelector[]>;
  obtenerMateriaPorId(id: number): Promise<Materia | null>;
  obtenerMateriaPorNombre(nombre: string): Promise<Materia | null>;
  actualizarMateria(id: number, materia: Materia): Promise<void>;
  activarMateria(id: number): Promise<void>;
  desactivarMateria(id: number): Promise<void>;
  obtenerGradosDeMateria(idMateria: number): Promise<GradoDeMateria[]>;
  obtenerMateriasParaReporte(idGrado: number | null): Promise<FilaMateriaGradoReporte[]>;
}
