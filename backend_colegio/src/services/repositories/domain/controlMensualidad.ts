// Fila del reporte de control de mensualidades: una fila por inscripción activa
// del ciclo activo, cruzada contra el pago del mes/año consultado.
export interface ControlMensualidadFila {
  id_inscripcion: number;
  id_alumno: string;
  alumno: string;
  id_grado: number;
  grado: string;
  id_seccion: number;
  seccion: string;
  estado: 'pagado' | 'pendiente';
  monto_pagado: number | null;
  fecha: string | null;
  // Total de meses pagados de esta inscripción en todo el ciclo activo (no solo el mes consultado).
  meses_pagados: number;
}

export interface MesPendiente {
  mes: number;
  anio: number;
}

/** Un mes de mensualidad ya pagado por una inscripción en un ciclo (detalle_pago_mensualidad
 *  + pagos_mensualidades activo), insumo para armar el reporte de solvencia. */
export interface PagoMensualidadDeMes {
  mes: number;
  monto_pagado: number;
  fecha: string | Date;
  numero_comprobante: string;
}

/** Fila del reporte de solvencia de mensualidad: un mes (enero a octubre, límite hasta
 *  el cual el colegio recibe inscripciones) de UN alumno/inscripción, pagado o pendiente. */
export interface SolvenciaMesFila {
  mes: number;
  anio: number;
  estado: 'pagado' | 'pendiente';
  monto_pagado: number | null;
  fecha: string | Date | null;
  numero_comprobante: string | null;
}
