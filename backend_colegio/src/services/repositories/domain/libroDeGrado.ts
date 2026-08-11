export interface LibroDeGrado {
  id_libro: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}
