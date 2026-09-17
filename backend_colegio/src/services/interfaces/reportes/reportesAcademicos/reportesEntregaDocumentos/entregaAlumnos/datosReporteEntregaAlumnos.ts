export interface FilaEntregaReporte {
  entregadoPor: string;
  alumno: string;
  encargado: string;
  documento: string;
  fechaEntrega: string | Date | null;
  estado: 'pendiente' | 'entregado' | 'incompleto';
}

export interface ResumenEntregaReporte {
  totalRegistros: number;
  entregados: number;
  pendientes: number;
  incompletos: number;
}

export interface DatosReporteEntregaAlumnos {
  anioCiclo: number;
  resumen: ResumenEntregaReporte;
  filas: FilaEntregaReporte[];
}
