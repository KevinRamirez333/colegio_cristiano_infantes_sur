import { DetallePagoUniforme } from './detallePagoUniforme';

export interface PagoUniforme {
  id_pago?: number;
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  total?: number;
  estado?: 'activo' | 'inactivo';
  encargado?: string;
  ciclo_anio?: number;
  ciclo_descripcion?: string | null;
}

export interface PagoUniformeConDetalle extends PagoUniforme {
  detalle: DetallePagoUniforme[];
}
