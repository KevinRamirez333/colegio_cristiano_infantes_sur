/** Forma que expone GET /pagos-inscripciones y GET /pagos-inscripciones/:id (cabecera).
 *  ciclo_anio/ciclo_descripcion no se guardan en pago_inscripciones: vienen de un JOIN
 *  contra ciclo_escolar solo para mostrarlos en el listado (igual que en pagos-actividades). */
export interface PagoInscripcion {
  id_pago: number;
  id_encargado: number;
  id_ciclo: number;
  numero_comprobante: string;
  fecha: string;
  total: number;
  estado: 'activo' | 'inactivo';
  encargado: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
  // Nombres de los alumnos del detalle, separados por coma.
  alumnos: string | null;
}

/** Una línea del detalle de un pago ya guardado. `desc_pronto_pago` es el descuento por
 *  pronto pago (automático); `descuento_adicional` es un descuento MANUAL (ej. hermanos,
 *  caso especial) decidido caso por caso al cobrar, con `motivo_descuento` obligatorio si es > 0. */
export interface DetallePagoInscripcion {
  id_detalle: number;
  id_pago: number;
  id_alumno: string;
  id_grado: number;
  monto_base: number;
  desc_pronto_pago: number;
  descuento_adicional: number;
  motivo_descuento: string | null;
  subtotal: number;
  alumno: string;
  grado: string;
}

export interface PagoInscripcionConDetalle extends PagoInscripcion {
  detalle: DetallePagoInscripcion[];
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

/** Catálogo de alumnos (GET /alumnos/selector, ya filtrado a activos), para el modo
 *  "buscar por alumno" del modal de creación (cuando no se tiene a mano el nombre del
 *  encargado). */
export interface AlumnoOpcion {
  id_alumno: string;
  nombre: string;
  apellido: string;
}

/** Encargado vinculado a un alumno (GET /alumnos/:id/encargados). Un alumno puede
 *  tener más de uno (ej. padre y madre) — el modal deja elegir cuál si aplica. */
export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de grados disponible para elegir en cada línea (GET /grados/selector, ya
 *  filtrado a activos). */
export interface GradoCatalogo {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  nivel: string;
}

/** Ciclo escolar (GET /ciclo-escolar). El modal de creación NO deja elegir uno: solo
 *  puede haber un ciclo activo a la vez, así que siempre se usa ese (ver cicloActivoTexto
 *  en CrearPagoInscripcion.vue). Esta lista solo sirve para encontrarlo. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Precio de inscripción configurado para un grado en un ciclo (GET /precios-inscripcion?id_ciclo=X).
 *  estado=false (precio desactivado) se trata igual que "sin configurar" para efectos
 *  de esta estimación: el backend también lo rechaza al guardar. */
export interface PrecioInscripcionEstimado {
  id_grado: number;
  grado: string;
  id_ciclo: number;
  monto: number | null;
  estado: 'activo' | 'inactivo' | null;
}

/** Descuento por pronto pago configurado para el ciclo (GET /descuento-inscripcion?id_ciclo=X).
 *  Se usa solo para ESTIMAR en el modal si aplicará según la fecha elegida; el backend
 *  vuelve a calcularlo al guardar, esto no reemplaza esa validación. */
export interface DescuentoProntoPagoInscripcion {
  id_ciclo: number;
  fecha_limite: string | null;
  monto_descuento: number;
}

/** Fila editable de la tabla dinámica del modal de creación. El descuento adicional es
 *  100% manual: siempre inicia en 0, no hay ningún valor sugerido/precargado. */
export interface LineaDetalleFormulario {
  id_alumno: string;
  id_grado: number | null;
  descuentoAdicional: number;
  motivoDescuento: string;
}

/** Filtros que arma el modal de reporte para GET /pagos-inscripciones/reportes/ingresos. */
export interface FiltrosReportePagoInscripcion {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}

/** Payload que espera POST /pagos-inscripciones. */
export interface DatosNuevoPagoInscripcion {
  id_encargado: number;
  id_ciclo: number;
  numero_comprobante: string;
  fecha: string;
  detalle: {
    id_alumno: string;
    id_grado: number;
    descuento_adicional?: number;
    motivo_descuento?: string | null;
  }[];
}
