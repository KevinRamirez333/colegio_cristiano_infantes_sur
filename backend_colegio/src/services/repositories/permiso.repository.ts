import { Permiso } from './domain/permiso';

// Fila para el selector de permisos (/permisos/selector): lo que necesitan la matriz
// Rol-Permiso y las excepciones por Usuario para armar su checklist (modulo/accion sí
// hacen falta, a diferencia de otros selectores no se puede recortar a solo id/nombre).
// Ya viene filtrado solo a permisos activos, por eso no trae el campo estado.
export interface PermisoSelector {
  id_permiso: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion?: string;
}

export interface PermisoRepository {
  obtenerTodosPermisos(): Promise<Permiso[]>;
  obtenerPermisosSelector(): Promise<PermisoSelector[]>;
  obtenerPermisoPorId(id: number): Promise<Permiso | null>;
  obtenerPermisoPorCodigo(codigo: string): Promise<Permiso | null>;
  crearPermiso(permiso: Permiso): Promise<number>;
  actualizarPermiso(id: number, permiso: Permiso): Promise<void>;
  desactivarPermiso(id: number): Promise<void>;
  activarPermiso(id: number): Promise<void>;
}
