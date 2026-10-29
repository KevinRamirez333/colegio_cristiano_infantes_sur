import { GradoSeccion } from '../repositories/domain/gradoSeccion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface GradoSeccionServiceInterface {
  crear(gradoSeccion: GradoSeccion, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorId(id: number): Promise<GradoSeccion | null>;
  actualizarCapacidad(id: number, capacidad: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activar(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivar(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
