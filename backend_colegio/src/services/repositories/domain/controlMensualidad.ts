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
