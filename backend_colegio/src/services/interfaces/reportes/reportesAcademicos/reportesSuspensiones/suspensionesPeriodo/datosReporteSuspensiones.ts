export interface FilaSuspensionReporte {
  alumno: string;
  motivo: string;
  fechaInicio: string | Date;
  fechaFin: string | Date;
  estado: 'activa' | 'anulada' | 'finalizada';
}

export interface ResumenSuspensionesReporte {
  totalRegistros: number;
  activas: number;
  finalizadas: number;
  anuladas: number;
}

export interface DatosReporteSuspensiones {
  resumen: ResumenSuspensionesReporte;
  filas: FilaSuspensionReporte[];
}
