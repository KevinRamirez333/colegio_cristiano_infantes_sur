export interface Paquete {
  id_paquete?: number;
  id_grado: number;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
  grado?: string;
  // Calculado: suma del monto de los libros activos vinculados al paquete (ver
  // paquete.repository.mysql.ts). Paquetes no tiene columna de precio propia.
  monto?: number;
}
