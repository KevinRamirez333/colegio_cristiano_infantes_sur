export interface Suspension {
  id_suspension?: number;
  id_alumno: string;
  id_ciclo: number;
  motivo: string;
  fecha_inicio: string;
  fecha_fin: string;
  observaciones?: string;
  estado?: 'activa' | 'anulada';
  nombre?: string;
  apellido?: string;
}
