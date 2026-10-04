export interface DetallePagoMensualidad {
  id_detalle?: number;
  id_pago_mensualidad?: number;
  id_alumno: string;
  id_inscripcion: number;
  mes: number;
  // Solo en lectura: se obtiene con JOIN a ciclo_escolar, ya no es columna del detalle.
  anio?: number;
  monto_pagado?: number;
  alumno?: string;
  grado?: string;
  seccion?: string;
}
