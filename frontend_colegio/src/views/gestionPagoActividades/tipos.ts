/** Forma que expone GET /pagos-actividades y GET /pagos-actividades/:id (cabecera). */
export interface PagoActividad {
  id_pago: number;
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  total: number;
  estado: 'activo' | 'inactivo';
  encargado: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
  /** Nombres de los alumnos del pago, separados por coma. */
  alumnos?: string | null;
}

/** Una línea del detalle de un pago ya guardado. */
export interface DetallePagoActividad {
  id_detalle: number;
  id_pago: number;
  id_actividad: number;
  id_alumno: string;
  precio_unitario: number;
  subtotal: number;
  actividad: string;
  alumno: string;
}

export interface PagoActividadConDetalle extends PagoActividad {
  detalle: DetallePagoActividad[];
}

/** Encargado disponible para elegir en el modal de creación (GET /encargados). */
export interface EncargadoOpcion {
  id_encargado: number;
  nombre: string;
  apellido: string;
  dpi: string;
}

/** Alumno de un encargado (GET /encargados/:id/alumnos). */
export interface AlumnoDeEncargado {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado?: 'activo' | 'inactivo';
}

/** Catálogo de actividades disponible para elegir en cada línea (GET /actividades).
 *  A diferencia de gestionActividades/tipos.ts, aquí sí importa id_ciclo: el pago
 *  solo debe ofrecer actividades del ciclo escolar activo. */
export interface ActividadCatalogo {
  id_actividad: number;
  id_ciclo: number;
  nombre: string;
  monto: number;
  estado: 'activa' | 'anulada' | 'finalizada';
}

/** Fila editable de la tabla dinámica del modal de creación. Sin cantidad: cada
 *  línea es un alumno pagando una actividad una sola vez. */
export interface LineaDetalleFormulario {
  id_alumno: string;
  id_actividad: number | null;
}

/** Payload que espera POST /pagos-actividades. */
export interface DatosNuevoPagoActividad {
  id_encargado: number;
  fecha: string;
  /** Solo cuando la fecha no es hoy; queda en la bitácora. */
  motivo_bitacora?: string;
  detalle: { id_actividad: number; id_alumno: string }[];
}

/** Ciclo escolar (GET /ciclo-escolar), usado para elegir el ciclo del reporte de
 *  ingresos. A diferencia de otros módulos, aquí SÍ se cargan también los ciclos
 *  cerrados: el reporte debe poder consultar ciclos anteriores, no solo el activo. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Filtros que arma el modal de reporte para GET /pagos-actividades/reportes/ingresos. */
export interface FiltrosReportePagoActividad {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}
