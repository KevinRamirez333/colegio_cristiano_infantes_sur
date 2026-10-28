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

/** Datos que emite el modal de edición (EditarPermiso.vue). Código, módulo y acción no se envían: son inmutables. */
export interface DatosEdicionPermiso {
  id_permiso: number;
  nombre: string;
  descripcion: string;
}
