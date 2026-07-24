export interface Adelanto {
  id_adelanto?: number;
  id_empleado: number;
  id_ciclo: number;
  fecha: string;
  monto_total: number;
  saldo_pendiente?: number;
  estado?: 'pendiente' | 'descontado' | 'anulado';
  nombre?: string;
  apellido?: string;
}
