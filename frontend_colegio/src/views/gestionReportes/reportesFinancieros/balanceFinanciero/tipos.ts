/** Ciclo escolar (GET /ciclo-escolar), usado para preseleccionar el ciclo activo en el
 *  modal pero dejando editable la opción de elegir uno cerrado. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  estado: 'activo' | 'cerrado';
}

/** Filtros que arma el modal para GET /finanzas/reportes/balance-financiero. */
export interface FiltrosReporteBalance {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}
