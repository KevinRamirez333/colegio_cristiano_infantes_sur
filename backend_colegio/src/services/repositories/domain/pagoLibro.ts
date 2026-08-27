import { DetallePagoLibro } from './detallePagoLibro';

export interface PagoLibro {
  id_pago_libro?: number;
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  total?: number;
  estado?: 'activo' | 'inactivo';
  encargado?: string;
  ciclo_anio?: number;
  ciclo_descripcion?: string | null;
  // Nombres de los alumnos del detalle, separados por coma (ver QUERY_CABECERA).
  alumnos?: string | null;
}

export interface PagoLibroConDetalle extends PagoLibro {
  detalle: DetallePagoLibro[];
}
