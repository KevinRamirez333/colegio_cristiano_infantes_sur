export interface EntregaDocumento {
  id_entrega?: number;
  id_alumno: string;
  id_documento: number;
  id_ciclo: number;
  fecha_entrega?: string;
  estado?: 'pendiente' | 'entregado' | 'incompleto';
  nombre?: string;
  apellido?: string;
}
