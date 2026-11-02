import { DetallePagoMensualidad } from './detallePagoMensualidad';

// A diferencia del resto de módulos de pago (id_pago genérico), aquí la PK se
// llama explícitamente id_pago_mensualidad (ver bd_colegio.sql, Requerimiento 17).
export interface PagoMensualidad {
  id_pago_mensualidad?: number;
  id_encargado: number;
  id_ciclo: number;
  numero_comprobante: string;
  fecha: string;
  total?: number;
  estado?: 'activo' | 'inactivo';
  encargado?: string;
  ciclo_anio?: number;
  ciclo_descripcion?: string | null;
  // Nombres de los alumnos del detalle, separados por coma (ver QUERY_CABECERA).
  alumnos?: string | null;
  // Números de mes pagados en el detalle, separados por coma y en orden ("1,2,3").
  meses?: string | null;
}

export interface PagoMensualidadConDetalle extends PagoMensualidad {
  detalle: DetallePagoMensualidad[];
}

export interface FiltrosPagosMensualidad {
  texto?: string;
  estado?: 'activo' | 'inactivo';
  // Número de mes (1-12) que debe aparecer en el detalle del pago.
  mes?: number;
  pagina: number;
  por_pagina: number;
}

export interface TotalesPorEstado {
  activo: number;
  inactivo: number;
}

export interface PaginaPagosMensualidad {
  pagos: PagoMensualidad[];
  total: number;
  totales_por_estado: TotalesPorEstado;
  pagina: number;
  por_pagina: number;
}
