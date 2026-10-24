/** Forma que expone GET /editoriales. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Editorial {
  id_editorial: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearEditorial.vue). */
export interface DatosNuevaEditorial {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarEditorial.vue). */
export interface DatosEdicionEditorial {
  id_editorial: number;
  nombre: string;
}
