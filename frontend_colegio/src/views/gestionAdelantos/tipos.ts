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

/** Forma que expone GET /empleados/selector (ya viene filtrado a empleados activos). */
export interface EmpleadoDisponible {
  id_empleado: number;
  nombre: string;
  apellido: string;
}

/** Datos que emite el modal de creación (CrearAdelanto.vue). `motivo` es la razón del adelanto;
 *  `motivo_bitacora` solo se llena cuando la fecha elegida no es la de hoy. */
export interface DatosNuevoAdelanto {
  id_empleado: number | null;
  monto_total: number | null;
  fecha: string;
  motivo: string;
  motivo_bitacora: string;
}

/** Datos que emite el modal de edición (EditarAdelanto.vue). El empleado y la fecha no se
 *  editan. `motivo` es la razón del adelanto; `motivo_bitacora` es el motivo del cambio y es
 *  siempre obligatorio. */
export interface DatosEdicionAdelanto {
  id_adelanto: number;
  monto_total: number | null;
  motivo: string;
  motivo_bitacora: string;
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

/** Motivo que emite ModalAnularConMotivo.vue al confirmar la anulación. */
export interface DatosAnulacionAdelanto {
  motivo: string;
}
