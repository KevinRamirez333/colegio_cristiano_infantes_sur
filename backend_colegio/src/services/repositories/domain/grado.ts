export interface Grado {
  id_grado?: number;
  id_nivel: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
  nivel?: string;
}
