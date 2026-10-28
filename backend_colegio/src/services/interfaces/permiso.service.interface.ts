import { Permiso } from '../repositories/domain/permiso';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosEditablesPermiso, PermisoSelector } from '../repositories/permiso.repository';

export interface PermisoServiceInterface {
  obtenerTodosPermisos(): Promise<Permiso[]>;
  obtenerPermisosSelector(): Promise<PermisoSelector[]>;
  obtenerPermisoPorId(id: number): Promise<Permiso | null>;
  actualizarPermiso(id: number, datos: DatosEditablesPermiso, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarPermiso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarPermiso(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
}
