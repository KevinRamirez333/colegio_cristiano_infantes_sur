/** Forma que expone GET /documentos. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Documento {
  id_documento: number;
  nombre: string;
  descripcion: string | null;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearDocumento.vue). */
export interface DatosNuevoDocumento {
  nombre: string;
  descripcion: string;
}

/** Datos que emite el modal de edición (EditarDocumento.vue). */
export interface DatosEdicionDocumento {
  id_documento: number;
  nombre: string;
  descripcion: string;
}
