/** Forma que expone GET /existencias-uniformes: una fila por uniforme y talla. En la BD los
 *  estados son booleanos (tinyint 0/1); el backend los traduce a 'activo' | 'inactivo'. */
export interface ExistenciaUniforme {
  id_uniforme_talla: number;
  id_uniforme: number;
  id_talla: number;
  existencias: number;
  estado: 'activo' | 'inactivo';
  uniforme: string;
  monto: number;
  uniforme_estado: 'activo' | 'inactivo';
  talla: string;
  talla_estado: 'activo' | 'inactivo';
}

/** Uniforme elegible en el modal de creación (GET /uniformes). */
export interface UniformeOpcion {
  id_uniforme: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Talla elegible en el modal de creación (GET /tallas). */
export interface TallaOpcion {
  id_talla: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearExistenciaUniforme.vue). */
export interface DatosNuevaExistencia {
  id_uniforme: number;
  id_talla: number;
  existencias: number;
}

/** Datos que emite el modal de edición (EditarExistenciaUniforme.vue). Solo se editan las
 *  existencias: el uniforme y la talla identifican la fila y los pagos dependen de ellos. */
export interface DatosEdicionExistencia {
  id_uniforme_talla: number;
  existencias: number;
  /** Obligatorio solo si cambió la cantidad (es un ajuste de inventario). */
  motivo_bitacora: string;
}
