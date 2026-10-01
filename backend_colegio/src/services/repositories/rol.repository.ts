import { Rol } from "./domain/rol";
import { Permiso } from "./domain/permiso";

// Fila para el selector de roles (/roles/selector): solo lo mínimo que necesita el
// combo de rol al crear/editar un usuario. Ya viene filtrado solo a roles activos, por
// eso no trae el campo estado.
export interface RolSelector {
  id_rol: number;
  nombre: string;
}

export interface RolRepository {
  obtenerTodosRoles(): Promise<Rol[]>;
  obtenerRolesSelector(): Promise<RolSelector[]>;
  obtenerRolPorId(id: number): Promise<Rol | null>;
  crearRol(rol:Rol): Promise<number>;
  actualizarRol(id: number, rol: Rol): Promise<void>;
  desactivarRol(id: number): Promise<void>;
  activarRol(id: number): Promise<void>;
  obtenerPermisosDeRol(id: number): Promise<Permiso[]>;
  asignarPermisos(id: number, idsPermiso: number[]): Promise<void>;
}

