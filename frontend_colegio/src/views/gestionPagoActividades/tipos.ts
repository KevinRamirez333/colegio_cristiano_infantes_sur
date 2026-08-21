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
  estado: 'activa' | 'anulada';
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
  detalle: { id_actividad: number; id_alumno: string }[];
}
