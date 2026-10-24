/** Forma que expone GET /recepcion-documentos. El backend solo hace JOIN con alumnos
 *  (nombre/apellido); el nombre del tipo de documento se resuelve en el frontend contra el
 *  catálogo de /tipos-documento ya cargado, no viaja en esta respuesta. */
export interface RecepcionDocumento {
  id_recepcion: number;
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  id_encargado: number;
  fecha_recepcion: string | null;
  estado: 'pendiente' | 'recibido' | 'incompleto';
  estadoRegistro: 'activo' | 'inactivo';
  nombre: string;
  apellido: string;
  encargado_nombre: string;
  encargado_apellido: string;
}

/** Alumno tal como lo expone GET /alumnos/selector (ya viene filtrado a alumnos activos). */
export interface AlumnoDisponible {
  id_alumno: string;
  nombre: string;
  apellido: string;
}

/** Encargado vinculado a un alumno (GET /alumnos/:id/encargados). Un alumno puede tener
 *  varios (ej. papá y mamá); en Recepción se elige cuál entrega los documentos. */
export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Ciclo escolar activo (viene de GET /ciclo-escolar): el id_ciclo de una recepción
 *  no lo elige el usuario, siempre es el ciclo activo al momento de crearla. */
export interface CicloEscolarActivo {
  id_ciclo: number;
  anio: number;
}

/** Datos que emite el modal de creación (CrearRecepcionDocumento.vue). Un documento se
 *  registra cuando llega, así que al crear solo puede estar recibido o incompleto;
 *  'pendiente' únicamente se asigna al editar. */
export interface DatosNuevaRecepcion {
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  id_encargado: number;
  estado: 'recibido' | 'incompleto';
  fecha_recepcion: string;
}

/** Datos que emite el modal de edición (EditarRecepcionDocumento.vue). No incluye id_alumno
 *  ni id_tipo_documento: si hay que corregir el alumno o el documento, se anula esta recepción
 *  (fuera de alcance por ahora) y se crea una nueva. */
export interface DatosEdicionRecepcion {
  id_recepcion: number;
  estado: 'pendiente' | 'recibido' | 'incompleto';
  fecha_recepcion: string;
}
