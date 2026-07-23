/**
 * Forma que expone GET /catedraticos: empleados cuyo cargo corresponde a
 * catedrático, con su estado de vinculación en la tabla catedraticos
 * ('inactivo' si nunca se ha marcado, no solo si se desmarcó).
 */
export interface Catedratico {
  id_empleado: number;
  nombre: string;
  apellido: string;
  dpi: string | null;
  tipo: string;
  cargo: string;
  estado: 'activo' | 'inactivo';
}
