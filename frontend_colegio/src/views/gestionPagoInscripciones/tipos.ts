/** Forma que expone GET /pagos-inscripciones y GET /pagos-inscripciones/:id (cabecera).
 *  ciclo_anio/ciclo_descripcion no se guardan en pago_inscripciones: vienen de un JOIN
 *  contra ciclo_escolar solo para mostrarlos en el listado (igual que en pagos-actividades). */
export interface PagoInscripcion {
  id_pago: number;
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  total: number;
  estado: 'activo' | 'inactivo';
  encargado: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
}

/** Una línea del detalle de un pago ya guardado. */
export interface DetallePagoInscripcion {
  id_detalle: number;
  id_pago: number;
  id_alumno: string;
  id_grado: number;
  monto_base: number;
  descuento: number;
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
}

/** Alumno de un encargado (GET /encargados/:id/alumnos). */
export interface AlumnoDeEncargado {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado?: 'activo' | 'inactivo';
}

/** Catálogo de grados activos disponible para elegir en cada línea (GET /grados). */
export interface GradoCatalogo {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
  nivel: string;
}

/** Ciclo escolar disponible para el selector manual (GET /ciclo-escolar). A diferencia
 *  de Pago-Actividades, aquí no se restringe solo al ciclo activo: se puede pagar por
 *  adelantado la inscripción de un ciclo que todavía no inicia. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Precio de inscripción configurado para un grado en un ciclo (GET /precios-inscripcion?id_ciclo=X). */
export interface PrecioInscripcionEstimado {
  id_grado: number;
  grado: string;
  id_ciclo: number;
  monto: number | null;
}

/** Fila editable de la tabla dinámica del modal de creación. */
export interface LineaDetalleFormulario {
  id_alumno: string;
  id_grado: number | null;
}

/** Payload que espera POST /pagos-inscripciones. */
export interface DatosNuevoPagoInscripcion {
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  detalle: { id_alumno: string; id_grado: number }[];
}
