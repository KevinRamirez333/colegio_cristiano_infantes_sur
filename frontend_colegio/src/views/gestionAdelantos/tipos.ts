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
  motivo: string;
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
  motivo: string;
}

/** Datos que emite el modal de edición (EditarAdelanto.vue). */
export interface DatosEdicionAdelanto {
  id_adelanto: number;
  id_empleado: number | null;
  monto_total: number | null;
  fecha: string;
  motivo: string;
}

/** Ciclo escolar (GET /ciclo-escolar), usado para elegir el ciclo del reporte de
 *  adelantos. A diferencia de otros módulos, aquí SÍ se cargan también los ciclos
 *  cerrados: el reporte debe poder consultar ciclos anteriores, no solo el activo. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Filtros que arma el modal de reporte para GET /adelantos/reportes/periodo. */
export interface FiltrosReporteAdelanto {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}

/** Motivo que emite AnularAdelanto.vue al confirmar la anulación. */
export interface DatosAnulacionAdelanto {
  motivo: string;
}

/** Forma que expone GET /adelantos/:id/historial-anulacion. A diferencia del historial
 *  de precio de actividades/uniformes/libros (que puede tener varias filas), un adelanto
 *  anulado no vuelve a 'pendiente', así que como máximo hay una fila por adelanto. */
export interface HistorialAnulacionAdelanto {
  id_historial: number;
  id_adelanto: number;
  usuario: string;
  motivo: string;
  fecha_anulacion: string;
}
