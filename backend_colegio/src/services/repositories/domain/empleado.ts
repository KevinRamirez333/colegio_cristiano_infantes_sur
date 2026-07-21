export interface Empleado {
  id_empleado?: number;
  id_tipo: number;
  id_cargo: number;
  nombre: string;
  apellido: string;
  dpi?: string | null;
  nit?: string | null;
  fecha_ingreso?: string | null;
  salario_base: number;
  estado?: 'activo' | 'inactivo';
  tipo?: string;
  cargo?: string;
}
