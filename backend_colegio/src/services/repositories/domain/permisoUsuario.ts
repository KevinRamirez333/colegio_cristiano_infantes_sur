export interface PermisoUsuario {
  id_permiso: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion?: string;
  permitido: boolean;
  estado?: 'activo' | 'inactivo';
}
