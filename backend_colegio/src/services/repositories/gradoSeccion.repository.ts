import { GradoSeccion } from './domain/gradoSeccion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface GradoSeccionRepository {
  crear(gradoSeccion: GradoSeccion, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorId(id: number): Promise<GradoSeccion | null>;
  obtenerPorGradoSeccionYCiclo(idGrado: number, idSeccion: number, idCiclo: number): Promise<GradoSeccion | null>;
  actualizarCapacidad(id: number, capacidad: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activar(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivar(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
