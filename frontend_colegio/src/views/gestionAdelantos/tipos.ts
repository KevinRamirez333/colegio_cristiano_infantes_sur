/** Forma que expone GET /adelantos y GET /adelantos/:id. fecha es DATE en MySQL, mysql2 la
 * serializa como ISO 8601 con hora 00:00:00.000Z (igual que en planillas/ciclo escolar).
 * monto_total y saldo_pendiente son DECIMAL: mysql2 los devuelve como texto. */
export interface Adelanto {
  id_adelanto: number;
  id_empleado: number;
  id_ciclo: number;
  fecha: string;
  monto_total: number | string;
  saldo_pendiente: number | string;
  estado: 'pendiente' | 'descontado' | 'anulado';
  nombre: string;
  apellido: string;
}

/** Forma que expone GET /empleados (solo lo que necesita el buscador de este módulo). */
export interface EmpleadoDisponible {
  id_empleado: number;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearAdelanto.vue). */
export interface DatosNuevoAdelanto {
  id_empleado: number | null;
  monto_total: number | null;
  fecha: string;
}

/** Datos que emite el modal de edición (EditarAdelanto.vue). */
export interface DatosEdicionAdelanto {
  id_adelanto: number;
  id_empleado: number | null;
  monto_total: number | null;
  fecha: string;
}
