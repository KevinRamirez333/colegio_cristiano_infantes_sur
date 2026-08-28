export interface RecepcionDocumento {
  id_recepcion?: number;
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  fecha_recepcion?: string;
  estado?: 'pendiente' | 'entregado' | 'incompleto';
  nombre?: string;
  apellido?: string;
}
