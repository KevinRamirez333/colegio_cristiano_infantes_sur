export interface Libro {
  id_libro?: number;
  nombre: string;
  descripcion?: string;
  monto: number;
  existencias: number;
  estado?: 'activo' | 'inactivo';
}
