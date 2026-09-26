import { GradoSeccion } from '../repositories/domain/gradoSeccion';

export interface GradoSeccionServiceInterface {
  crear(gradoSeccion: GradoSeccion): Promise<number>;
  obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorId(id: number): Promise<GradoSeccion | null>;
  actualizarCapacidad(id: number, capacidad: number): Promise<void>;
  activar(id: number): Promise<void>;
  desactivar(id: number): Promise<void>;
}
