import { DetallePagoActividad } from './detallePagoActividad';

export interface PagoActividad {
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

export interface PagoActividadConDetalle extends PagoActividad {
  detalle: DetallePagoActividad[];
}
