import { Rol } from '../repositories/domain/rol';
import { Permiso } from '../repositories/domain/permiso';
import { RolSelector } from '../repositories/rol.repository';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface RolServiceInterface {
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
