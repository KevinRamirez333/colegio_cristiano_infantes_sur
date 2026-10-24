export interface RecepcionDocumento {
  id_recepcion?: number;
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  id_encargado: number;
  fecha_recepcion?: string | null;
  estado?: 'pendiente' | 'recibido' | 'incompleto';
  estadoRegistro?: 'activo' | 'inactivo';
  nombre?: string;
  apellido?: string;
  encargado_nombre?: string;
  encargado_apellido?: string;
}
