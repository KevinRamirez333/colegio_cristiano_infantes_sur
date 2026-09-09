export interface Egreso {
  id_egreso?: number;
  id_tipo_egreso: number;
  id_ciclo?: number;
  fecha: string;
  descripcion?: string | null;
  monto: number;
  estado?: 'activo' | 'inactivo';
  tipo_egreso?: string;
  ciclo_anio?: number;
  ciclo_descripcion?: string | null;
}
