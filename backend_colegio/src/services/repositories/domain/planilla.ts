export interface Planilla {
  id_planilla?: number;
  id_ciclo: number;
  mes: number;
  anio: number;
  fecha_pago: string;
  estado?: 'activo' | 'inactivo';
}
