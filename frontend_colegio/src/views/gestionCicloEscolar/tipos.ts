/** Forma que expone GET /ciclo-escolar. fecha_inicio/fecha_fin son columnas DATE en MySQL;
 * el driver mysql2 las devuelve como Date y se serializan como ISO 8601 con hora 00:00:00.000Z
 * (mismo comportamiento que fecha_pago en planillas). `estado` siempre llega como texto. */
export interface CicloEscolar {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  fecha_inicio: string;
  fecha_fin: string;
  estado: 'activo' | 'cerrado';
}

/** Datos que emite el modal de creación (CrearCicloEscolar.vue). */
export interface DatosNuevoCicloEscolar {
  anio: number | null;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
}

/** Datos que emite el modal de edición (EditarCicloEscolar.vue). */
export interface DatosEdicionCicloEscolar {
  id_ciclo: number;
  anio: number | null;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
}
