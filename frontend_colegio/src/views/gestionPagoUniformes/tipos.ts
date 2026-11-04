/** Forma que expone GET /pagos-uniformes y GET /pagos-uniformes/:id (cabecera). */
export interface PagoUniforme {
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
export interface DetallePagoUniforme {
  id_detalle: number;
  id_pago: number;
  id_uniforme_talla: number;
  id_alumno: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  uniforme: string;
  talla: string;
  alumno: string;
}

export interface PagoUniformeConDetalle extends PagoUniforme {
  detalle: DetallePagoUniforme[];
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

/** Catálogo de uniformes por talla disponible para elegir en cada línea
 *  (GET /existencias-uniformes): una fila por uniforme y talla, con el precio del
 *  uniforme y las existencias de esa talla. */
export interface UniformeCatalogo {
  id_uniforme_talla: number;
  uniforme: string;
  talla: string;
  monto: number;
  existencias: number;
  estado: 'activo' | 'inactivo';
  uniforme_estado: 'activo' | 'inactivo';
  talla_estado: 'activo' | 'inactivo';
}

/** Fila editable de la tabla dinámica del modal de creación. */
export interface LineaDetalleFormulario {
  id_alumno: string;
  id_uniforme_talla: number | null;
  cantidad: number;
}

/** Payload que espera POST /pagos-uniformes. */
export interface DatosNuevoPagoUniforme {
  id_encargado: number;
  fecha: string;
  /** Solo cuando la fecha no es hoy; queda en la bitácora. */
  motivo_bitacora?: string;
  detalle: { id_uniforme_talla: number; id_alumno: string; cantidad: number }[];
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

/** Filtros que arma el modal de reporte para GET /pagos-uniformes/reportes/ingresos. */
export interface FiltrosReportePagoUniforme {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}
