/** Forma que expone GET /permisos. `codigo` es inmutable una vez creado el permiso. */
export interface Permiso {
  id_permiso: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearPermiso.vue). */
export interface DatosNuevoPermiso {
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion: string;
}

/** Datos que emite el modal de edición (EditarPermiso.vue). El `codigo` no se envía: es inmutable. */
export interface DatosEdicionPermiso {
  id_permiso: number;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion: string;
}
