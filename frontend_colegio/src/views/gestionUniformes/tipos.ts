/** Forma que expone GET /uniformes. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Uniforme {
  id_uniforme: number;
  nombre: string;
  descripcion: string | null;
  monto: number;
  existencias: number;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearUniforme.vue). */
export interface DatosNuevoUniforme {
  nombre: string;
  descripcion: string;
  monto: number;
  existencias: number;
}

/** Datos que emite el modal de edición (EditarUniforme.vue). */
export interface DatosEdicionUniforme extends DatosNuevoUniforme {
  id_uniforme: number;
}
