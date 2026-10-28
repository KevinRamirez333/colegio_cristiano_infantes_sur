import { Permiso } from './domain/permiso';
import { InfoAutorBitacora } from './domain/bitacora';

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

// Lo único que se puede editar de un permiso: código, módulo y acción son inmutables
// porque el control de acceso decide con el par módulo + acción escrito en el código.
export type DatosEditablesPermiso = Pick<Permiso, 'nombre' | 'descripcion'>;

export interface PermisoRepository {
  obtenerTodosPermisos(): Promise<Permiso[]>;
  obtenerPermisosSelector(): Promise<PermisoSelector[]>;
  obtenerPermisoPorId(id: number): Promise<Permiso | null>;
  actualizarPermiso(id: number, datos: DatosEditablesPermiso, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarPermiso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarPermiso(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
}
