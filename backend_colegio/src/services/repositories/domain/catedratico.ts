export interface Catedratico {
  id_empleado: number;
  estado?: 'activo' | 'inactivo';
  nombre?: string;
  apellido?: string;
  cargo?: string;
  tipo?: string;
}
