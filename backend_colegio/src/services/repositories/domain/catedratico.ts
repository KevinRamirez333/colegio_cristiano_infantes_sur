export interface Catedratico {
  id_empleado: number;
  nombre: string;
  apellido: string;
  dpi: string | null;
  tipo: string;
  cargo: string;
  estado: 'activo' | 'inactivo';
}
