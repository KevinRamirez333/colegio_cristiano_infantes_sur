export interface TipoDocumento {
  id_tipo_documento?: number;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
}
