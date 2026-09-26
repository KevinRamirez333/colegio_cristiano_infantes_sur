export interface Planilla {
  id_planilla?: number;
  id_ciclo: number;
  mes: number;
  fecha_pago: string;
  estado?: 'activo' | 'inactivo';
  ciclo_anio?: number;
}
