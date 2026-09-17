export interface FilaDocumentacionReporte {
  alumno: string;
  documento: string;
  fechaRecepcion: string | Date | null;
  estado: 'pendiente' | 'recibido' | 'incompleto';
}

export interface ResumenDocumentacionReporte {
  totalRegistros: number;
  recibidos: number;
  pendientes: number;
  incompletos: number;
}

export interface DatosReporteDocumentacionAlumnos {
  anioCiclo: number;
  resumen: ResumenDocumentacionReporte;
  filas: FilaDocumentacionReporte[];
}
