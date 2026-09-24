/** Forma que expone GET /actividades. El ciclo escolar lo resuelve el backend
 *  automáticamente (siempre es el ciclo activo al momento de crear), así que
 *  no aparece aquí ni se pide en los formularios. */
export interface Actividad {
  id_actividad: number;
  nombre: string;
  descripcion: string | null;
  tipo: 'académica' | 'cultural' | 'deportiva';
  monto: number;
  fecha_actividad: string | null;
  hora_inicio: string | null;
  estado: 'activa' | 'anulada' | 'finalizada';
}

/** Datos que emite el modal de creación (CrearActividad.vue). */
export interface DatosNuevaActividad {
  nombre: string;
  descripcion: string;
  tipo: 'académica' | 'cultural' | 'deportiva';
  monto: number;
  fecha_actividad: string;
  hora_inicio: string;
}

/** Datos que emite el modal de edición (EditarActividad.vue). */
export interface DatosEdicionActividad {
  id_actividad: number;
  nombre: string;
  descripcion: string;
  tipo: 'académica' | 'cultural' | 'deportiva';
  monto: number;
  fecha_actividad: string;
  hora_inicio: string;
}

/** Ciclo escolar (GET /ciclo-escolar), usado solo por el modal de reporte: a diferencia
 *  del resto del módulo (que nunca pide el ciclo), el reporte sí lo exige para poder
 *  consultar también ciclos cerrados, calcado del reporte de Entrega de Documentación. */
export interface CicloOpcionReporte {
  id_ciclo: number;
  anio: number;
  estado: 'activo' | 'cerrado';
}

/** Filtros que arma el modal de reporte para GET /actividades/reportes/periodo. */
export interface FiltrosReporteActividades {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}
