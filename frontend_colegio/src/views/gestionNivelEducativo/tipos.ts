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

/** Datos que emite el modal de edición (EditarNivelEducativo.vue). motivo/
 *  fecha_modificacion solo van cuando monto_mensual realmente cambió: el
 *  backend los exige en ese caso para dejar constancia en el historial. */
export interface DatosEdicionNivel {
  id_nivel: number;
  nombre: string;
  monto_mensual: number;
  motivo?: string | null;
  fecha_modificacion?: string | null;
}

/** Fila del historial de cambios de precio de un nivel educativo
 *  (GET /niveles-educativos/:id/historial-precio). */
export interface HistorialPrecioNivel {
  id_historial: number;
  id_nivel: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
