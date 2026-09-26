import { GradoSeccion } from './domain/gradoSeccion';

export interface GradoSeccionRepository {
  crear(gradoSeccion: GradoSeccion): Promise<number>;
  obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorId(id: number): Promise<GradoSeccion | null>;
  obtenerPorGradoSeccionYCiclo(idGrado: number, idSeccion: number, idCiclo: number): Promise<GradoSeccion | null>;
  actualizarCapacidad(id: number, capacidad: number): Promise<void>;
  activar(id: number): Promise<void>;
  desactivar(id: number): Promise<void>;
}
