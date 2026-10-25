export type AccionBitacora = 'INSERT' | 'UPDATE' | 'DELETE' | 'ANULACION';

// Quién hizo la acción y desde dónde. Se arma una vez por petición (obtenerInfoAutorBitacora)
// y se pasa hacia el repositorio, igual que hoy se pasa idUsuario.
export interface InfoAutorBitacora {
  id_usuario: number;
  direccion_ip: string | null;
  dispositivo: string | null;
}
//	Lo que se registrara en la bitácora
export interface EntradaBitacora extends InfoAutorBitacora {
  tabla_afectada: string;
  registro_id: string | number;
  descripcion_resumen: string | null;
  proceso: string;
  accion: AccionBitacora;
  motivo?: string | null;
  datos_anteriores?: Record<string, unknown> | null;
  datos_nuevos?: Record<string, unknown> | null;
}
// Lo que se obtiene de la bitácora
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
  creado_en: string;
}

export interface FiltrosBitacora {
  proceso?: string;
  accion?: AccionBitacora;
  texto?: string;
  fecha_desde?: string; // YYYY-MM-DD
  fecha_hasta?: string; // YYYY-MM-DD
  pagina: number;
  por_pagina: number;
}

export type TotalesPorAccion = Record<AccionBitacora, number>;

export interface PaginaBitacora {
  registros: RegistroBitacora[];
  total: number;
  totales_por_accion: TotalesPorAccion;
  pagina: number;
  por_pagina: number;
}
