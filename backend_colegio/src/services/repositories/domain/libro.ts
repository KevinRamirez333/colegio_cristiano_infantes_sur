export interface Libro {
  id_libro?: number;
  nombre: string;
  descripcion?: string;
  monto: number;
  existencias: number;
  id_editorial: number;
  // Solo viene en las lecturas (nombre de la editorial), no se envía al guardar.
  editorial?: string;
  estado?: 'activo' | 'inactivo';
}
