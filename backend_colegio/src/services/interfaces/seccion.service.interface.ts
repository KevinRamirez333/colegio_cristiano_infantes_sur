import { Seccion } from '../repositories/domain/seccion';

export interface SeccionServiceInterface {
  crearSeccion(seccion: Seccion): Promise<number>;
  obtenerSecciones(): Promise<Seccion[]>;
  obtenerSeccionPorId(id: number): Promise<Seccion | null>;
  actualizarSeccion(id: number, seccion: Seccion): Promise<void>;
  activarSeccion(id: number): Promise<void>;
  desactivarSeccion(id: number): Promise<void>;
}
