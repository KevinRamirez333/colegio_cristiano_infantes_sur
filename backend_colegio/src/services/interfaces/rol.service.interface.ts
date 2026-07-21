import { Rol } from '../repositories/domain/rol';
import { Permiso } from '../repositories/domain/permiso';

export interface RolServiceInterface {
  obtenerTodosRoles(): Promise<Rol[]>;
  obtenerRolPorId(id: number): Promise<Rol | null>;
  crearRol(rol: Rol): Promise<number>;
  actualizarRol(id: number, rol: Rol): Promise<void>;
  desactivarRol(id: number): Promise<void>;
  activarRol(id: number): Promise<void>;
  obtenerPermisosDeRol(id: number): Promise<Permiso[]>;
  asignarPermisos(id: number, idsPermiso: number[]): Promise<void>;
}
