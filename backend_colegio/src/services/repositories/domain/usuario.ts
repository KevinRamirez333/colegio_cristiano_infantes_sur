export interface Usuario {
  id_usuario?: number;
  id_empleado: number;
  nombre_usuario: string;
  password_hash: string;
  email: string;
  estado?: 'activo' | 'inactivo';
  rol?: string | null;
  id_rol?: number | null;
  nombre_empleado?: string;
  apellido_empleado?: string;
}
