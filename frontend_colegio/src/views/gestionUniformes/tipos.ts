/** Forma que expone GET /uniformes. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Uniforme {
  id_uniforme: number;
  nombre: string;
  descripcion: string | null;
  monto: number;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearUniforme.vue). Las existencias ya no se
 *  capturan aquí: se registran por talla en Existencias de uniformes. */
export interface DatosNuevoUniforme {
  nombre: string;
  descripcion: string;
  monto: number;
}

/** Datos que emite el modal de edición (EditarUniforme.vue). `motivo` solo va presente
 *  cuando el monto cambió respecto al uniforme original (el backend lo exige en ese
 *  caso; si el monto no cambió, se manda undefined y no se pide justificación). */
export interface DatosEdicionUniforme extends DatosNuevoUniforme {
  id_uniforme: number;
  motivo?: string;
}

/** Una modificación registrada al precio de un uniforme (GET /uniformes/:id/historial).
 *  Solo existen filas cuando se EDITA el monto de un uniforme ya existente. */
export interface HistorialPrecioUniforme {
  id_historial: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
