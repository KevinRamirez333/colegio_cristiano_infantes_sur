export interface Adelanto {
  id_adelanto?: number;
  id_empleado: number;
  id_ciclo: number;
  fecha: string;
  monto_total: number;
  motivo: string;
  saldo_pendiente?: number;
  estado?: 'pendiente' | 'descontado' | 'anulado';
  nombre?: string;
  apellido?: string;
}
