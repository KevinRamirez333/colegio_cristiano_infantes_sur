/** Forma que expone GET /tallas. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Talla {
  id_talla: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearTalla.vue). */
export interface DatosNuevaTalla {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarTalla.vue). */
export interface DatosEdicionTalla {
  id_talla: number;
  nombre: string;
}
