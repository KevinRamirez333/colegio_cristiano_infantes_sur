export interface Uniforme {
  id_uniforme?: number;
  nombre: string;
  descripcion?: string;
  monto: number;
  existencias: number;
  estado?: 'activo' | 'inactivo';
}
