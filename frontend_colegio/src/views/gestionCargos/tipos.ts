/** Forma que expone GET /cargos. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Cargo {
  id_cargo: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearCargo.vue). */
export interface DatosNuevoCargo {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarCargo.vue). */
export interface DatosEdicionCargo {
  id_cargo: number;
  nombre: string;
}
