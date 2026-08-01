/** Forma que expone GET /libros. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Libro {
  id_libro: number;
  nombre: string;
  descripcion: string | null;
  monto: number;
  existencias: number;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearLibro.vue). */
export interface DatosNuevoLibro {
  nombre: string;
  descripcion: string;
  monto: number;
  existencias: number;
}

/** Datos que emite el modal de edición (EditarLibro.vue). */
export interface DatosEdicionLibro extends DatosNuevoLibro {
  id_libro: number;
}
