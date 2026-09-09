/** Forma que expone GET /tipos-egreso. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface TipoEgreso {
  id_tipo_egreso: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearTipoEgreso.vue). */
export interface DatosNuevoTipoEgreso {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarTipoEgreso.vue). */
export interface DatosEdicionTipoEgreso {
  id_tipo_egreso: number;
  nombre: string;
}
