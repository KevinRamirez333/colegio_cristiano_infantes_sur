/** Forma que expone GET /entrega-documentos. El backend solo hace JOIN con alumnos
 *  (nombre/apellido); el nombre del tipo de documento, del encargado y del empleado se
 *  resuelven en el frontend contra sus catálogos ya cargados, no viajan en esta respuesta. */
export interface EntregaDocumento {
  id_entrega: number;
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  id_empleado: number;
  id_encargado: number;
  fecha_entrega: string | null;
  estado: 'pendiente' | 'entregado' | 'incompleto';
  estadoRegistro: 'activo' | 'inactivo';
  nombre: string;
  apellido: string;
}

/** Alumno tal como lo expone GET /alumnos (solo lo que necesita el buscador de este módulo). */
export interface AlumnoDisponible {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Ciclo escolar activo (viene de GET /ciclo-escolar): el id_ciclo de una entrega
 *  no lo elige el usuario, siempre es el ciclo activo al momento de crearla. */
export interface CicloEscolarActivo {
  id_ciclo: number;
  anio: number;
}

/** Empleado tal como lo expone GET /empleados (solo lo que necesita esta pantalla para
 *  resolver el nombre del empleado de la sesión, que es quien entrega el documento). */
export interface EmpleadoDisponible {
  id_empleado: number;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Encargado tal como lo expone GET /encargados (solo lo que necesita el listado para
 *  mostrar a quién se le entregó el documento). */
export interface EncargadoDisponible {
  id_encargado: number;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Encargado vinculado a un alumno (GET /alumnos/:id/encargados). Un alumno puede tener
 *  más de uno (ej. padre y madre) — el modal de creación deja elegir cuál recibe el
 *  documento si aplica. */
export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearEntregaDocumento.vue). id_empleado siempre
 *  es el de la sesión (no se elige); id_encargado se resuelve a partir del alumno elegido. */
export interface DatosNuevaEntrega {
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  id_empleado: number;
  id_encargado: number;
  fecha_entrega: string;
}

/** Datos que emite el modal de edición (EditarEntregaDocumento.vue). No incluye alumno,
 *  documento, empleado ni encargado: si hay que corregir alguno de esos, se anula esta
 *  entrega (fuera de alcance por ahora) y se crea una nueva. */
export interface DatosEdicionEntrega {
  id_entrega: number;
  estado: 'pendiente' | 'entregado' | 'incompleto';
  fecha_entrega: string;
}
