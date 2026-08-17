/** Forma que expone GET /inscripciones. alumno/grado/seccion/ciclo vienen de los JOIN
 *  que hace el backend; siempre scopeado al ciclo escolar activo, por eso el ciclo
 *  no se pide en ningún formulario. */
export interface Inscripcion {
  id_inscripcion: number;
  id_alumno: string;
  id_seccion: number;
  alumno: string;
  grado: string;
  seccion: string;
  ciclo: string;
  fecha_inscripcion: string;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de alumnos activos para el buscador de CrearInscripcion (viene de GET /alumnos). */
export interface AlumnoParaInscripcion {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de secciones activas para los buscadores (viene de GET /secciones; `grado`
 *  ya viene del JOIN que hace ese backend). */
export interface SeccionParaInscripcion {
  id_seccion: number;
  nombre: string;
  grado: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearInscripcion.vue). fecha_inscripcion se
 *  calcula en el navegador con la fecha local del usuario (ver utils/fechaLocal.ts),
 *  nunca se le pide al backend. */
export interface DatosNuevaInscripcion {
  id_alumno: string;
  id_seccion: number;
  fecha_inscripcion: string;
}

/** Datos que emite el modal de edición (EditarInscripcion.vue). Solo se traslada de sección. */
export interface DatosCambioSeccion {
  id_inscripcion: number;
  id_seccion: number;
}
