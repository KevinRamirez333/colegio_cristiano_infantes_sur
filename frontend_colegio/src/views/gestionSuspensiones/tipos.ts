/** Forma que expone GET /suspensiones. El ciclo escolar lo resuelve el backend
 *  automáticamente (siempre es el ciclo activo al momento de crear), así que
 *  no aparece aquí ni se pide en los formularios. */
export interface Suspension {
  id_suspension: number;
  id_alumno: string;
  nombre: string;
  apellido: string;
  motivo: string;
  fecha_inicio: string;
  fecha_fin: string;
  observaciones: string | null;
  /** 'finalizada' la pone sola el backend cuando fecha_fin ya pasó (comparado
   *  contra la fecha del servidor de BD); no se elige a mano. */
  estado: 'activa' | 'anulada' | 'finalizada';
}

/** Alumno tal como lo expone GET /alumnos (solo lo que necesita el buscador de este módulo). */
export interface AlumnoDisponible {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearSuspension.vue). */
export interface DatosNuevaSuspension {
  id_alumno: string;
  motivo: string;
  fecha_inicio: string;
  fecha_fin: string;
  observaciones: string;
}

/** Datos que emite el modal de edición (EditarSuspension.vue). No incluye id_alumno:
 *  el alumno de una suspensión no se reasigna, si hace falta cambiar de alumno hay
 *  que anular esta suspensión y crear una nueva. */
export interface DatosEdicionSuspension {
  id_suspension: number;
  motivo: string;
  fecha_inicio: string;
  fecha_fin: string;
  observaciones: string;
}

/** Filtros que arma el modal de reporte para GET /suspensiones/reportes/periodo.
 *  Sin ciclo escolar: igual que el resto del módulo, ese concepto no se pide en
 *  los formularios (ver comentario de Suspension arriba). */
export interface FiltrosReporteSuspension {
  fechaInicio: string;
  fechaFin: string;
}
