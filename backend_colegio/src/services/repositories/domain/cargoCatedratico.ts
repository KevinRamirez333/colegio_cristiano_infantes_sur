export interface CargoCatedratico {
  id_cargo: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}
