import { Seccion } from './domain/seccion';

export interface SeccionRepository {
  crearSeccion(seccion: Seccion): Promise<number>;
  obtenerSecciones(): Promise<Seccion[]>;
  obtenerSeccionPorId(id: number): Promise<Seccion | null>;
  obtenerSeccionPorNombreYGrado(nombre: string, id_grado: number): Promise<Seccion | null>;
  actualizarSeccion(id: number, seccion: Seccion): Promise<void>;
  activarSeccion(id: number): Promise<void>;
  desactivarSeccion(id: number): Promise<void>;
}
