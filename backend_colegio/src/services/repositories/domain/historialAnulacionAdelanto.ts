// Un adelanto anulado no vuelve a 'pendiente' (ver adelanto.service.ts), así que a
// diferencia de historial_precio_actividad/uniforme/libro (que pueden tener varias
// filas), aquí solo existe como máximo una fila por adelanto.
export interface HistorialAnulacionAdelanto {
  id_historial: number;
  id_adelanto: number;
  id_usuario: number;
  usuario?: string;
  motivo: string;
  fecha_anulacion: string;
}
