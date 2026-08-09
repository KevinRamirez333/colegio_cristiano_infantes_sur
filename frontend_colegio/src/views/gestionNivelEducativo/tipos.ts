/** Forma que expone GET /niveles-educativos. */
export interface NivelEducativo {
  id_nivel: number;
  nombre: string;
  monto_mensual: number;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearNivelEducativo.vue). */
export interface DatosNuevoNivel {
  nombre: string;
  monto_mensual: number;
}

/** Datos que emite el modal de edición (EditarNivelEducativo.vue). */
export interface DatosEdicionNivel {
  id_nivel: number;
  nombre: string;
  monto_mensual: number;
}
