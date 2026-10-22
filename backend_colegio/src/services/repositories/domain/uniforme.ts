export interface Uniforme {
  id_uniforme?: number;
  nombre: string;
  descripcion?: string;
  monto: number;
  estado?: 'activo' | 'inactivo';
}
