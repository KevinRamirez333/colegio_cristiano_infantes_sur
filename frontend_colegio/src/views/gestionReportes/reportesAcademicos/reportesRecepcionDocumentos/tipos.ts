/** Catálogo de ciclos (GET /ciclo-escolar, sin filtrar): a diferencia de la creación de
 *  una recepción (siempre el ciclo activo), el reporte debe poder consultar también un
 *  ciclo cerrado, igual que el resto de reportes de rango de fechas. */
export interface CicloOpcionReporte {
  id_ciclo: number;
  anio: number;
  estado: 'activo' | 'cerrado';
}

export interface FiltrosReporteDocumentacion {
  fechaInicio: string;
  fechaFin: string;
  idCiclo: number;
}
