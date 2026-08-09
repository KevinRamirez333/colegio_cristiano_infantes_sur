/** Forma que expone GET /secciones. `grado` viene del JOIN que hace el backend contra grados. */
export interface Seccion {
  id_seccion: number;
  id_grado: number;
  nombre: string;
  capacidad: number;
  estado: 'activo' | 'inactivo';
  grado: string;
}

/** Catálogo de grados activos que se ofrece en el <select> de Grado. */
export interface GradoDisponible {
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearSeccion.vue). */
export interface DatosNuevaSeccion {
  id_grado: number;
  nombre: string;
  capacidad: number;
}

/** Datos que emite el modal de edición (EditarSeccion.vue). */
export interface DatosEdicionSeccion {
  id_seccion: number;
  id_grado: number;
  nombre: string;
  capacidad: number;
}
