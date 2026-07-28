export interface Empleado {
  id_empleado?: number;
  id_tipo: number;
  id_cargo: number;
  nombre: string;
  apellido: string;
  dpi?: string | null;
  nit?: string | null;
  direccion: string;
  telefono: string;
  fecha_ingreso?: string | null;
  salario_base: number;
  estado?: 'activo' | 'inactivo';
  tipo?: string;
  cargo?: string;
}
