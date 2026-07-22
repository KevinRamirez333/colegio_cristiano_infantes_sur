/** Forma que expone GET /tipos-empleado. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface TipoEmpleado {
  id_tipo: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearTipoEmpleado.vue). */
export interface DatosNuevoTipoEmpleado {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarTipoEmpleado.vue). */
export interface DatosEdicionTipoEmpleado {
  id_tipo: number;
  nombre: string;
}
