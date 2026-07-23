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

/** Forma que expone GET /tipos-empleado/:id/cargos: cargos vinculados a un tipo (activos e inactivos). */
export interface CargoTipoEmpleado {
  id_cargo: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /cargos (solo lo que necesita el buscador de este módulo). */
export interface CargoDisponible {
  id_cargo: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite CargosDeTipoEmpleado.vue al vincular un cargo. */
export interface DatosAsignarCargo {
  id_tipo: number;
  id_cargo: number;
}

/** Datos que emite CargosDeTipoEmpleado.vue al desvincular un cargo (no lo elimina, solo cambia su estado). */
export interface DatosDesactivarCargo {
  id_tipo: number;
  id_cargo: number;
}
