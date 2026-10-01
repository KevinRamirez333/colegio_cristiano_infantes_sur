import { Seccion } from '../repositories/domain/seccion';
import { SeccionSelector } from '../repositories/seccion.repository';

export interface SeccionServiceInterface {
  crearSeccion(seccion: Seccion): Promise<number>;
  obtenerSecciones(): Promise<Seccion[]>;
  obtenerSeccionesSelector(): Promise<SeccionSelector[]>;
  obtenerSeccionPorId(id: number): Promise<Seccion | null>;
  actualizarSeccion(id: number, seccion: Seccion): Promise<void>;
  activarSeccion(id: number): Promise<void>;
  desactivarSeccion(id: number): Promise<void>;
}
