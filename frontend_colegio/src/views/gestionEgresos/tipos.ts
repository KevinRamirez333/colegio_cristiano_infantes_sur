/** Forma que expone GET /egresos y GET /egresos/:id (registro plano, sin detalle). */
export interface Egreso {
  id_egreso: number;
  id_tipo_egreso: number;
  id_ciclo: number;
  fecha: string;
  descripcion: string | null;
  monto: number;
  estado: 'activo' | 'inactivo';
  tipo_egreso: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
}

/** Tipo de egreso disponible para elegir en el modal de creación (GET /tipos-egreso). */
export interface TipoEgresoOpcion {
  id_tipo_egreso: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Payload que espera POST /egresos. El id_ciclo lo resuelve el backend con el ciclo activo. */
export interface DatosNuevoEgreso {
  id_tipo_egreso: number;
  fecha: string;
  descripcion?: string | null;
  monto: number;
}

/** Ciclo escolar (GET /ciclo-escolar), usado para elegir el ciclo del reporte de
 *  egresos. A diferencia de otros módulos, aquí SÍ se cargan también los ciclos
 *  cerrados: el reporte debe poder consultar ciclos anteriores, no solo el activo. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Filtros que arma el modal de reporte para GET /egresos/reportes/egresos. */
export interface FiltrosReporteEgreso {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}
