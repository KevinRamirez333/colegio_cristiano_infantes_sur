export interface ExistenciaUniforme {
  id_uniforme_talla?: number;
  id_uniforme: number;
  id_talla: number;
  existencias: number;
  estado?: 'activo' | 'inactivo';
  // Datos del uniforme y la talla; solo vienen en las lecturas (JOIN), no se escriben.
  uniforme?: string;
  monto?: number;
  uniforme_estado?: 'activo' | 'inactivo';
  talla?: string;
  talla_estado?: 'activo' | 'inactivo';
}
