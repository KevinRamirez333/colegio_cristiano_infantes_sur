/** Acciones que registra la bitácora (mismas que acepta el filtro de GET /bitacora). */
export type AccionBitacora = 'INSERT' | 'UPDATE' | 'DELETE' | 'ANULACION';

/** Una fila de GET /bitacora. datos_anteriores/datos_nuevos solo traen los campos que cambiaron (UPDATE) o los del registro creado (INSERT). */
export interface RegistroBitacora {
  id_bitacora: number;
  id_usuario: number;
  usuario: string;
  tabla_afectada: string;
  registro_id: string;
  descripcion_resumen: string | null;
  proceso: string;
  accion: AccionBitacora;
  motivo: string | null;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  direccion_ip: string | null;
  dispositivo: string | null;
  /** 'YYYY-MM-DD HH:mm:ss', ya formateado por el backend. */
  creado_en: string;
}

export type TotalesPorAccion = Record<AccionBitacora, number>;

/** Respuesta de GET /bitacora: una página de registros más los totales con los filtros aplicados. */
export interface PaginaBitacora {
  registros: RegistroBitacora[];
  total: number;
  totales_por_accion: TotalesPorAccion;
  pagina: number;
  por_pagina: number;
}

/** Filtros que viajan como query params; '' significa "sin filtro". */
export interface FiltrosBitacora {
  texto: string;
  proceso: string;
  accion: AccionBitacora | '';
  fecha_desde: string;
  fecha_hasta: string;
}

/** Una línea de la tabla Campo / Antes / Después del detalle. */
export interface CambioBitacora {
  campo: string;
  antes: string;
  despues: string;
}
