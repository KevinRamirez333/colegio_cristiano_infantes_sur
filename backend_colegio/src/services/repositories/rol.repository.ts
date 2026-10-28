import { Rol } from "./domain/rol";
import { Permiso } from "./domain/permiso";
import { InfoAutorBitacora } from "./domain/bitacora";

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
  crearRol(rol: Rol, infoAutor: InfoAutorBitacora): Promise<number>;
  actualizarRol(id: number, rol: Rol, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarRol(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarRol(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerPermisosDeRol(id: number): Promise<Permiso[]>;
  asignarPermisos(id: number, idsPermiso: number[], infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
