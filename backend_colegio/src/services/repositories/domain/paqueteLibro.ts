export interface PaqueteLibro {
  id_libro: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
  monto?: number;
}
