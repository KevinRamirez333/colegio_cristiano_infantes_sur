/** Forma que expone GET /paquetes. `grado` viene del JOIN que hace el backend contra
 *  grados. `monto` es calculado (suma de sus libros activos vinculados): paquetes no
 *  tiene columna de precio propia. */
export interface Paquete {
  id_paquete: number;
  id_grado: number;
  nombre: string;
  descripcion: string | null;
  estado: 'activo' | 'inactivo';
  grado: string;
  monto: number;
}

/** Catálogo de grados (GET /grados/selector, ya filtrado a activos) que se ofrece en el
 *  <select> de Grado. */
export interface GradoDisponible {
  id_grado: number;
  nombre: string;
}

/** Datos que emite el modal de creación (CrearPaquete.vue). */
export interface DatosNuevoPaquete {
  id_grado: number;
  nombre: string;
  descripcion: string;
}

/** Datos que emite el modal de edición (EditarPaquete.vue). */
export interface DatosEdicionPaquete extends DatosNuevoPaquete {
  id_paquete: number;
}

/** Forma que expone GET /paquetes/:id/libros: un libro vinculado a un paquete. */
export interface LibroDePaquete {
  id_libro: number;
  nombre: string;
  monto: number;
  estado?: 'activo' | 'inactivo';
}

/** Forma que expone GET /grados/:id/libros: un libro vinculado a un grado (usado para
 * filtrar, en la cascada, qué libros se pueden ofrecer al armar un paquete de ese grado). */
export interface LibroDelGrado {
  id_libro: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}

/** Datos que emite LibrosDelPaquete.vue al vincular un libro. */
export interface DatosAsignarLibro {
  id_paquete: number;
  id_libro: number;
}

/** Datos que emite LibrosDelPaquete.vue al desvincular un libro. */
export interface DatosDesactivarLibro {
  id_paquete: number;
  id_libro: number;
}
