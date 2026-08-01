/** Forma que expone GET /materias. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Materia {
  id_materia: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearMateria.vue). */
export interface DatosNuevaMateria {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarMateria.vue). */
export interface DatosEdicionMateria {
  id_materia: number;
  nombre: string;
}
