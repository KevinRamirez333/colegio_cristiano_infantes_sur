import { Seccion } from './domain/seccion';

// Fila para el selector de secciones (/secciones/selector): solo lo mínimo que necesita
// el modal de asignación de secciones a un grado. Ya viene filtrado solo a secciones
// activas, por eso no trae el campo estado.
export interface SeccionSelector {
  id_seccion: number;
  nombre: string;
}

export interface SeccionRepository {
  crearSeccion(seccion: Seccion): Promise<number>;
  obtenerSecciones(): Promise<Seccion[]>;
  obtenerSeccionesSelector(): Promise<SeccionSelector[]>;
  obtenerSeccionPorId(id: number): Promise<Seccion | null>;
  obtenerSeccionPorNombre(nombre: string): Promise<Seccion | null>;
  actualizarSeccion(id: number, seccion: Seccion): Promise<void>;
  activarSeccion(id: number): Promise<void>;
  desactivarSeccion(id: number): Promise<void>;
}
