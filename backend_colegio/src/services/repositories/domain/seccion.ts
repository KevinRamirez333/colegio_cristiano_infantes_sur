export interface Seccion {
  id_seccion?: number;
  id_grado: number;
  nombre: string;
  capacidad: number;
  estado?: 'activo' | 'inactivo';
  grado?: string;
}
