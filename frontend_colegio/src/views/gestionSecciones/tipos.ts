/** Forma que expone GET /secciones. Catálogo puro de nombres ("A", "B", "C"): qué
 *  grado la ofrece y con qué capacidad se define en gestionSeccionesDeGrados. */
export interface Seccion {
  id_seccion: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearSeccion.vue). */
export interface DatosNuevaSeccion {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarSeccion.vue). */
export interface DatosEdicionSeccion {
  id_seccion: number;
  nombre: string;
}
