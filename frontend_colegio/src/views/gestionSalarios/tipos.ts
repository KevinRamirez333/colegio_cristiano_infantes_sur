/** Forma que expone GET /planillas. fecha_pago es DATE en MySQL; mysql2 la serializa
 * como ISO 8601 con hora 00:00:00.000Z (mismo comportamiento que en ciclo escolar). */
export interface Planilla {
  id_planilla: number;
  id_ciclo: number;
  mes: number;
  anio: number;
  fecha_pago: string;
  estado: 'activo' | 'inactivo';
}

/** Fila de detalle de una planilla. salario_base/adelantos/salario_liquido son DECIMAL
 * en MySQL: mysql2 los devuelve como texto, hay que envolverlos en Number() al mostrarlos. */
export interface DetallePlanilla {
  id_detalle: number;
  id_planilla: number;
  id_empleado: number;
  salario_base: number | string;
  adelantos: number | string;
  salario_liquido: number | string;
  nombre: string;
  apellido: string;
}

/** Forma que expone GET /planillas/:id. */
export interface PlanillaConDetalle extends Planilla {
  detalle: DetallePlanilla[];
}

/** Datos que emite el modal de creación (CrearSalario.vue). */
export interface DatosNuevaPlanilla {
  id_ciclo: number | null;
  mes: number | null;
  anio: number | null;
  fecha_pago: string;
}

/** Opción del selector de ciclo escolar (catálogo reducido, viene de GET /ciclo-escolar). */
export interface CicloEscolarOpcion {
  id_ciclo: number;
  anio: number;
  estado: 'activo' | 'cerrado';
}

/** Ciclo escolar para el reporte de salarios. A diferencia de CicloEscolarOpcion
 *  (que se usa para elegir el ciclo al generar una planilla), aquí SÍ se cargan
 *  también los ciclos cerrados: el reporte debe poder consultar periodos anteriores. */
export interface CicloOpcionReporte {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Filtros que arma el modal de reporte para GET /planillas/reportes/periodo.
 *  A diferencia de los demás reportes financieros, aquí no se elige un rango de
 *  fechas: las planillas son registros discretos (una por mes), así que el modal
 *  deja elegir directamente qué meses incluir, entre los que ya tienen planilla
 *  generada para el ciclo elegido. */
export interface FiltrosReporteSalarios {
  idCiclo: number;
  meses: number[];
}
