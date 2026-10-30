/** Forma que expone GET /libros. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Libro {
  id_libro: number;
  nombre: string;
  descripcion: string | null;
  monto: number;
  existencias: number;
  id_editorial: number;
  editorial: string;
  estado: 'activo' | 'inactivo';
}

/** Editorial para poblar el selector de CrearLibro/EditarLibro (GET /editoriales). */
export interface EditorialOpcion {
  id_editorial: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearLibro.vue). */
export interface DatosNuevoLibro {
  nombre: string;
  descripcion: string;
  monto: number;
  existencias: number;
  id_editorial: number;
}

/** Datos que emite el modal de edición (EditarLibro.vue). `motivo` solo va presente
 *  cuando el monto cambió respecto al libro original (el backend lo exige en ese caso;
 *  si el monto no cambió, se manda undefined y no se pide justificación). */
export interface DatosEdicionLibro extends Omit<DatosNuevoLibro, 'existencias'> {
  id_libro: number;
  motivo?: string;
}

/** Una modificación registrada al precio de un libro (GET /libros/:id/historial).
 *  Solo existen filas cuando se EDITA el monto de un libro ya existente. */
export interface HistorialPrecioLibro {
  id_historial: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}

/** Forma que expone GET /libros/:id/grados: un grado vinculado a un libro. */
export interface GradoDeLibro {
  id_grado: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}

/** Catálogo de grados (GET /grados/selector, ya filtrado a activos) que se ofrece en el
 *  buscador de "Vincular grado". */
export interface GradoDisponible {
  id_grado: number;
  nombre: string;
}

/** Datos que emite GradosDeLibro.vue al vincular un grado. */
export interface DatosAsignarGrado {
  id_libro: number;
  id_grado: number;
}

/** Datos que emite GradosDeLibro.vue al desvincular un grado. */
export interface DatosDesactivarGrado {
  id_libro: number;
  id_grado: number;
}
