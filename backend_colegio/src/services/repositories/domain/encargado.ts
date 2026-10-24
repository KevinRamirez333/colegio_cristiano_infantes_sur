export interface Encargado {
  id_encargado?: number;
  nombre: string;
  apellido: string;
  dpi: string;
  telefono?: string | null;
  direccion?: string | null;
  estado?: 'activo' | 'inactivo';
  alumnos?: string | null;
}
