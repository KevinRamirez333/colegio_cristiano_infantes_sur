// Quién anuló un registro, cuándo y por qué (leído de la bitácora, acción ANULACION). Un
// registro anulado no se reactiva, así que como máximo hay una fila por registro.
export interface HistorialAnulacion {
  id_historial: number;
  id_usuario: number;
  usuario?: string;
  motivo: string;
  fecha_anulacion: string;
}
