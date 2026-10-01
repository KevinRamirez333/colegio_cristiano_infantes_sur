import { Permiso } from '../repositories/domain/permiso';
import { PermisoSelector } from '../repositories/permiso.repository';

export interface PermisoServiceInterface {
  obtenerTodosPermisos(): Promise<Permiso[]>;
  obtenerPermisosSelector(): Promise<PermisoSelector[]>;
  obtenerPermisoPorId(id: number): Promise<Permiso | null>;
  crearPermiso(permiso: Permiso): Promise<number>;
  actualizarPermiso(id: number, permiso: Permiso): Promise<void>;
  desactivarPermiso(id: number): Promise<void>;
  activarPermiso(id: number): Promise<void>;
}
