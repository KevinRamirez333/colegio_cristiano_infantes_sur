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
}

/** Una línea del detalle de un pago ya guardado. */
export interface DetallePagoUniforme {
  id_detalle: number;
  id_pago: number;
  id_uniforme: number;
  id_alumno: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  uniforme: string;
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
}

/** Alumno de un encargado (GET /encargados/:id/alumnos). */
export interface AlumnoDeEncargado {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado?: 'activo' | 'inactivo';
}

/** Catálogo de uniformes disponible para elegir en cada línea (GET /uniformes). */
export interface UniformeCatalogo {
  id_uniforme: number;
  nombre: string;
  monto: number;
  existencias: number;
  estado: 'activo' | 'inactivo';
}

/** Fila editable de la tabla dinámica del modal de creación. */
export interface LineaDetalleFormulario {
  id_alumno: string;
  id_uniforme: number | null;
  cantidad: number;
}

/** Payload que espera POST /pagos-uniformes. */
export interface DatosNuevoPagoUniforme {
  id_encargado: number;
  fecha: string;
  detalle: { id_uniforme: number; id_alumno: string; cantidad: number }[];
}
