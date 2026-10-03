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

/** Forma que expone GET /cargos/catedraticos: cargos ya vinculados a esa categoría
 *  (ver CargosCatedratico.vue). No depende del nombre del cargo: el vínculo es por
 *  id_cargo (tabla cargo_catedratico), así que renombrar el cargo no lo rompe. */
export interface CargoCatedratico {
  id_cargo: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}

/** Datos que emite CargosCatedratico.vue al vincular un cargo. */
export interface DatosAsignarCargoCatedratico {
  id_cargo: number;
}

/** Datos que emite CargosCatedratico.vue al desvincular un cargo. */
export interface DatosDesactivarCargoCatedratico {
  id_cargo: number;
}
