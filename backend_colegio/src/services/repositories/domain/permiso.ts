export interface Permiso {
  id_permiso?: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
}
