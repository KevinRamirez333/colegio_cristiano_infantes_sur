export interface Paquete {
  id_paquete?: number;
  id_grado: number;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
  grado?: string;
}
