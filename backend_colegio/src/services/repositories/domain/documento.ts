export interface Documento {
  id_documento?: number;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
}
