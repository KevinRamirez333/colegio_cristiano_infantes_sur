import { DetallePagoInscripcion } from './detallePagoInscripcion';

export interface PagoInscripcion {
  id_pago?: number;
  id_encargado: number;
  id_ciclo: number;
  numero_comprobante: string;
  fecha: string;
  total?: number;
  estado?: 'activo' | 'inactivo';
  encargado?: string;
  ciclo_anio?: number;
  ciclo_descripcion?: string | null;
  // Nombres de los alumnos del detalle, separados por coma (ver QUERY_CABECERA).
  alumnos?: string | null;
}

export interface PagoInscripcionConDetalle extends PagoInscripcion {
  detalle: DetallePagoInscripcion[];
}
