export interface CatedraticoTurnoReporte {
  nombreCompleto: string;
  turno: 'entrada' | 'salida' | 'ambos';
}

// Una sola semana de recepción (elegida en el modal por su id): una única tabla con los
// catedráticos vigentes esa semana. Si no tiene ninguno, `catedraticos` viene vacío y el
// PDF lo indica.
export interface DatosReporteTurnosRecepcion {
  semanaInicio: string | Date;
  semanaFin: string | Date;
  catedraticos: CatedraticoTurnoReporte[];
}
