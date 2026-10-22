/** Forma que expone GET /grados. `nivel` viene del JOIN que hace el backend contra nivel_educativo. */
export interface Grado {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
  nivel: string;
}

/** Catálogo de niveles educativos activos que se ofrece en el <select> de Nivel. */
export interface NivelDisponible {
  id_nivel: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearGrado.vue). */
export interface DatosNuevoGrado {
  id_nivel: number;
  nombre: string;
}

/** Datos que emite el modal de edición (EditarGrado.vue). */
export interface DatosEdicionGrado {
  id_grado: number;
  id_nivel: number;
  nombre: string;
}

/** Forma que expone GET /grados/:id/materias: una materia vinculada a un grado. */
export interface MateriaDeGrado {
  id_materia: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}

/** Catálogo de materias (GET /materias/selector, ya filtrado a activas) que se ofrece en
 *  el buscador de "Vincular materia". */
export interface MateriaDisponible {
  id_materia: number;
  nombre: string;
}

/** Datos que emite MateriasDeGrado.vue al vincular una materia. */
export interface DatosAsignarMateria {
  id_grado: number;
  id_materia: number;
}

/** Datos que emite MateriasDeGrado.vue al desvincular una materia. */
export interface DatosDesactivarMateria {
  id_grado: number;
  id_materia: number;
}
