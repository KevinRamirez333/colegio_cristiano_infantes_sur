// Un pago de mensualidad anulado no se reactiva (ver pagoMensualidad.service.ts), así que
// solo existe como máximo una fila por pago, igual que historialAnulacionAdelanto.ts y
// historialAnulacionCiclo.ts.
export interface HistorialAnulacionMensualidad {
  id_historial: number;
  id_pago_mensualidad: number;
  id_usuario: number;
  usuario?: string;
  motivo: string;
  fecha_anulacion: string;
}
