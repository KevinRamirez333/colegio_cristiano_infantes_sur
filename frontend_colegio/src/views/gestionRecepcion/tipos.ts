/** Forma que expone GET /recepciones. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface RecepcionSemanal {
  id_recepcion: number;
  id_ciclo: number;
  semana_inicio: string;
  semana_fin: string;
  estado: 'activo' | 'anulado' | 'finalizado';
  ciclo: string;
}

/** Datos que emite el modal de creación (CrearRecepcion.vue). */
export interface DatosNuevaRecepcion {
  id_ciclo: number | null;
  semana_inicio: string;
  semana_fin: string;
  catedraticos: { id_empleado: number; turno: 'entrada' | 'salida' | 'ambos' }[];
}

/** Catedrático ya agregado (en memoria, aún sin guardar) a la semana que se está creando. */
export interface CatedraticoPorAsignar {
  id_empleado: number;
  nombre: string;
  apellido: string;
  turno: 'entrada' | 'salida' | 'ambos';
}

/** Datos que emite el modal de edición (EditarRecepcion.vue). */
export interface DatosEdicionRecepcion {
  id_recepcion: number;
  id_ciclo: number | null;
  semana_inicio: string;
  semana_fin: string;
}

/** Forma que expone GET /ciclo-escolar (solo lo que necesita el selector de este módulo). */
export interface CicloDisponible {
  id_ciclo: number;
  anio: number;
  estado: 'activo' | 'cerrado';
}

/** Forma que expone GET /recepciones/:id/catedraticos: catedráticos asignados a una semana (activos e inactivos). */
export interface DetalleRecepcion {
  id_detalle: number;
  id_recepcion: number;
  id_empleado: number;
  turno: 'entrada' | 'salida' | 'ambos';
  estado: 'activo' | 'inactivo';
  nombreCatedratico: string;
  apellidoCatedratico: string;
}

/** Forma que expone GET /catedraticos/selector (ya filtrado a catedráticos activos). */
export interface CatedraticoDisponible {
  id_empleado: number;
  nombre: string;
  apellido: string;
}

/** Datos que emite CatedraticosDeRecepcion.vue al asignar (o reasignar turno a) un catedrático. */
export interface DatosAsignarCatedratico {
  id_recepcion: number;
  id_empleado: number;
  turno: 'entrada' | 'salida' | 'ambos';
}

/** Datos que emite CatedraticosDeRecepcion.vue al desvincular un catedrático (no lo elimina, solo cambia su estado). */
export interface DatosDesvincularCatedratico {
  id_recepcion: number;
  id_empleado: number;
}

/** Datos que emite el modal del reporte de turnos (ModalReporteRecepcion.vue): la semana elegida. Las fechas sirven para el nombre de archivo de respaldo. */
export interface FiltrosReporteRecepcion {
  idRecepcion: number;
  semanaInicio: string;
  semanaFin: string;
}
