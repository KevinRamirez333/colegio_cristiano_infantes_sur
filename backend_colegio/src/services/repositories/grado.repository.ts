import { Grado } from './domain/grado';
import { LibroDeGrado } from './domain/libroDeGrado';
import { MateriaDeGrado } from './domain/materiaDeGrado';

// Fila para el selector de grados (/grados/selector): solo lo mínimo que necesitan los
// buscadores externos (libros, paquetes, precios de inscripción, pagos, inscripciones,
// catedráticos, secciones-de-grados, encargados, horarios, calificaciones). Ya viene
// filtrado solo a grados activos, por eso no trae el campo estado.
export interface GradoSelector {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  nivel: string;
}

export interface GradoRepository {
  crearGrado(grado: Grado): Promise<number>;
  obtenerGrados(): Promise<Grado[]>;
  obtenerGradosSelector(): Promise<GradoSelector[]>;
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
