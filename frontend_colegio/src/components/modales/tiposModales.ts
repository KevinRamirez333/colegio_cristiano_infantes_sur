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
