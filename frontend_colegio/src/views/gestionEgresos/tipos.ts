/** Forma que expone GET /egresos y GET /egresos/:id (registro plano, sin detalle). */
export interface Egreso {
  id_egreso: number;
  id_tipo_egreso: number;
  id_ciclo: number;
  fecha: string;
  descripcion: string | null;
  monto: number;
  estado: 'activo' | 'inactivo';
  tipo_egreso: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
}

/** Tipo de egreso disponible para elegir en el modal de creación (GET /tipos-egreso). */
export interface TipoEgresoOpcion {
  id_tipo_egreso: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Payload que espera POST /egresos. El id_ciclo lo resuelve el backend con el ciclo activo. */
export interface DatosNuevoEgreso {
  id_tipo_egreso: number;
  fecha: string;
  descripcion?: string | null;
  monto: number;
}
