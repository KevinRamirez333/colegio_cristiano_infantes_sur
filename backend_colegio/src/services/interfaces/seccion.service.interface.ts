import { Seccion } from '../repositories/domain/seccion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { SeccionSelector } from '../repositories/seccion.repository';

export interface SeccionServiceInterface {
  crearSeccion(seccion: Seccion, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerSecciones(): Promise<Seccion[]>;
  obtenerSeccionesSelector(): Promise<SeccionSelector[]>;
  obtenerSeccionPorId(id: number): Promise<Seccion | null>;
  actualizarSeccion(id: number, seccion: Seccion, infoAutor: InfoAutorBitacora): Promise<void>;
  activarSeccion(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarSeccion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
