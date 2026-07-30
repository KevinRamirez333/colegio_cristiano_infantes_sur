export interface Alumno {
  id_alumno: string;
  nombre: string;
  apellido: string;
  cui?: string | null;
  fecha_nacimiento?: string | null;
  genero?: 'M' | 'F' | null;
  direccion?: string | null;
  estado?: 'activo' | 'inactivo';
  encargados?: string | null;
}
