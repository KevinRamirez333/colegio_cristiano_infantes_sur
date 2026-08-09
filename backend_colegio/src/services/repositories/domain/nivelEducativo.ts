export interface NivelEducativo {
  id_nivel?: number;
  nombre: string;
  monto_mensual: number;
  estado?: 'activo' | 'inactivo';
}
