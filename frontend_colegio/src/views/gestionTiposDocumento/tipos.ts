/** Forma que expone GET /tipos-documento. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface TipoDocumento {
  id_tipo_documento: number;
  nombre: string;
  descripcion: string | null;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearTipoDocumento.vue). */
export interface DatosNuevoTipoDocumento {
  nombre: string;
  descripcion: string;
}

/** Datos que emite el modal de edición (EditarTipoDocumento.vue). */
export interface DatosEdicionTipoDocumento {
  id_tipo_documento: number;
  nombre: string;
  descripcion: string;
}
