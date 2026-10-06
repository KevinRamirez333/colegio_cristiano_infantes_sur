// Un ciclo anulado no se reactiva (ver cicloEscolar.service.ts), así que solo existe
// como máximo una fila por ciclo, igual que historialAnulacionAdelanto.ts.
export interface HistorialAnulacionCiclo {
  id_historial: number;
  id_ciclo: number;
  id_usuario: number;
  usuario?: string;
  motivo: string;
  fecha_anulacion: string;
}
