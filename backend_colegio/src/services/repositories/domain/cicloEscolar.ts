export interface CicloEscolar {
  id_ciclo?: number;
  anio: number;
  descripcion?: string | null;
  fecha_inicio: string;
  fecha_fin: string;
  estado?: 'activo' | 'cerrado' | 'anulado';
}
