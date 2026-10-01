export interface EntregaDocumento {
  id_entrega?: number;
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  id_empleado: number;
  id_encargado: number;
  fecha_entrega?: string;
  estado?: 'pendiente' | 'entregado' | 'incompleto';
  estadoRegistro?: 'activo' | 'inactivo';
  nombre?: string;
  apellido?: string;
  nombre_empleado?: string;
  apellido_empleado?: string;
}
