/** Lo que emite ModalMovimientoExistencia.vue: una entrada o salida de inventario con su motivo. */
export interface DatosMovimientoExistencia {
  tipo_movimiento: 'entrada' | 'salida';
  cantidad: number;
  motivo: string;
}

/** Forma que devuelve cualquier GET …/historial-anulacion (leído de la bitácora): quién
 *  anuló un registro, cuándo y por qué. Es lo que muestra ModalMotivoAnulacion.vue. */
export interface HistorialAnulacion {
  id_historial: number;
  usuario?: string;
  motivo: string;
  fecha_anulacion: string;
}

/** Un cambio que el usuario debe justificar antes de guardarse (ver ModalMotivosPorCambio.vue). */
export interface CambioPorJustificar {
  /** Identifica el cambio, ej. el id de la materia. */
  clave: string | number;
  /** Ej. "Matemáticas". */
  titulo: string;
  /** Texto opcional junto al título, ej. "Bimestre 2". */
  detalle?: string;
  valorAnterior: string | number;
  valorNuevo: string | number;
}
