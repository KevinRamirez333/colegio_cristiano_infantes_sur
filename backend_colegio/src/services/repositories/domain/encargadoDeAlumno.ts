export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  estado?: 'activo' | 'inactivo';
}
