// Una fila por cada cambio de la fecha de fin de un ciclo (a diferencia de la anulación,
// la fecha de fin sí se puede cambiar varias veces). Mismo patrón que
// historial_precio_actividad/uniforme/libro.
export interface HistorialFechaFinCiclo {
  id_historial: number;
  id_ciclo: number;
  id_usuario: number;
  usuario?: string;
  fecha_fin_anterior: string;
  fecha_fin_nueva: string;
  motivo: string;
  fecha_modificacion: string;
}

// Datos que el repositorio necesita para dejar la bitácora junto con el cambio de fecha.
// La fecha y hora del cambio no viaja aquí: la sella la BD (NOW()).
export interface CambioFechaFinCiclo {
  idUsuario: number;
  fechaFinAnterior: string;
  fechaFinNueva: string;
  motivo: string;
}

// Último movimiento vigente capturado en el ciclo: el cambio de fecha de fin no puede
// dejar pagos/egresos/planillas ni meses de mensualidad pagados fuera del rango.
export interface UltimoMovimientoCiclo {
  ultimaFecha: string | null; // 'YYYY-MM-DD'
  ultimoMesPagado: number | null;
}
