import { Permiso } from './domain/permiso';

export interface PermisoRepository {
  obtenerTodosPermisos(): Promise<Permiso[]>;
  obtenerPermisoPorId(id: number): Promise<Permiso | null>;
  obtenerPermisoPorCodigo(codigo: string): Promise<Permiso | null>;
  crearPermiso(permiso: Permiso): Promise<number>;
  actualizarPermiso(id: number, permiso: Permiso): Promise<void>;
  desactivarPermiso(id: number): Promise<void>;
  activarPermiso(id: number): Promise<void>;
}
