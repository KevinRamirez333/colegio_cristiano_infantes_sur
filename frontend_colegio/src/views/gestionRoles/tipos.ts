/** Forma que expone GET /roles. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Rol {
  id_rol: number;
  nombre: string;
  descripcion: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearRol.vue). */
export interface DatosNuevoRol {
  nombre: string;
  descripcion: string;
}

/** Datos que emite el modal de edición (EditarRol.vue). */
export interface DatosEdicionRol {
  id_rol: number;
  nombre: string;
  descripcion: string;
}

/** Forma que expone GET /permisos/selector (catálogo, ya filtrado a activos, sin el
 *  campo estado) y GET /roles/:id/permisos (asignados, con estado). */
export interface Permiso {
  id_permiso: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
}

/** Datos que emite el modal de permisos por rol (PermisosRol.vue): manda el arreglo completo, no un diff. */
export interface DatosPermisosRol {
  id_rol: number;
  idsPermiso: number[];
  motivo: string;
}
