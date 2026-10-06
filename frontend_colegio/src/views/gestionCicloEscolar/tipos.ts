/** Forma que expone GET /ciclo-escolar/historico. fecha_inicio/fecha_fin son columnas DATE en MySQL;
 * el driver mysql2 las devuelve como Date y se serializan como ISO 8601 con hora 00:00:00.000Z
 * (mismo comportamiento que fecha_pago en planillas). `estado` siempre llega como texto;
 * 'anulado' es terminal (un ciclo anulado no se reactiva). */
export interface CicloEscolar {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  fecha_inicio: string;
  fecha_fin: string;
  estado: 'activo' | 'cerrado' | 'anulado';
}

/** Datos que emite el modal de creación (CrearCicloEscolar.vue). */
export interface DatosNuevoCicloEscolar {
  anio: number | null;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
}

/** Datos que emite el modal de edición (EditarCicloEscolar.vue). El año y la fecha de
 * inicio no se editan (ver cicloEscolar.service.ts del backend). `motivo` solo se envía
 * cuando cambia la fecha de fin: el backend lo exige y deja bitácora. */
export interface DatosEdicionCicloEscolar {
  id_ciclo: number;
  descripcion: string;
  fecha_fin: string;
  motivo: string | null;
}

/** Motivo que emite AnularCicloEscolar.vue al confirmar la anulación. La fecha y hora
 * las sella el servidor. */
export interface DatosAnulacionCicloEscolar {
  motivo: string;
}

/** Forma que expone GET /ciclo-escolar/:id/historial-anulacion. Un ciclo anulado no se
 *  reactiva, así que como máximo hay una fila por ciclo. */
export interface HistorialAnulacionCiclo {
  id_historial: number;
  id_ciclo: number;
  id_usuario: number;
  usuario: string;
  motivo: string;
  fecha_anulacion: string;
}

/** Forma que expone GET /ciclo-escolar/:id/historial-fecha-fin: una fila por cada cambio
 *  de la fecha de fin del ciclo. */
export interface HistorialFechaFinCiclo {
  id_historial: number;
  id_ciclo: number;
  id_usuario: number;
  usuario: string;
  fecha_fin_anterior: string;
  fecha_fin_nueva: string;
  motivo: string;
  fecha_modificacion: string;
}
