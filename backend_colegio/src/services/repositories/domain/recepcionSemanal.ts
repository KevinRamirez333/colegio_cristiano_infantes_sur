export interface RecepcionSemanal {
  id_recepcion?: number;
  id_ciclo: number;
  semana_inicio: string;
  semana_fin: string;
  estado?: 'activo' | 'anulado' | 'finalizado';
  ciclo?: string;
}
