export interface CatedraticoTurnoReporte {
  nombreCompleto: string;
  turno: 'entrada' | 'salida' | 'ambos';
}

// Una tabla por cada semana real de recepcion_semanal que se traslape con el rango de
// fechas elegido en el modal (no se corta el rango mecánicamente cada 7 días); las
// semanas sin ningún catedrático vigente no generan tabla, mismo criterio que
// TablaPersonalReporte con "todos".
export interface SemanaTurnoReporte {
  semanaInicio: string | Date;
  semanaFin: string | Date;
  catedraticos: CatedraticoTurnoReporte[];
}

export interface DatosReporteTurnosRecepcion {
  semanas: SemanaTurnoReporte[];
}
