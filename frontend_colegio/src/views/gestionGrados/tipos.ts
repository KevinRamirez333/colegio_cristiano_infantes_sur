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
