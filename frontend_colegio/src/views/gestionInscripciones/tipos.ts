/** Forma que expone GET /inscripciones. alumno/grado/seccion/ciclo vienen de los JOIN
 *  que hace el backend; siempre scopeado al ciclo escolar activo, por eso el ciclo
 *  no se pide en ningún formulario. */
export interface Inscripcion {
  id_inscripcion: number;
  id_alumno: string;
  id_grado_seccion: number;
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

/** Catálogo de combinaciones grado+sección del ciclo activo para los buscadores (viene
 *  de GET /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre` al
 *  cargarlo). Reemplaza al viejo catálogo de `secciones` planas: ahora una sección solo
 *  existe "para un grado" a través de esta vinculación. */
export interface SeccionParaInscripcion {
  id_grado_seccion: number;
  grado: string;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearInscripcion.vue). fecha_inscripcion se
 *  calcula en el navegador con la fecha local del usuario (ver utils/fechaLocal.ts),
 *  nunca se le pide al backend. */
export interface DatosNuevaInscripcion {
  id_alumno: string;
  id_grado_seccion: number;
  fecha_inscripcion: string;
}

/** Datos que emite el modal de edición (EditarTrasladoInscripcion.vue). fecha_traslado se calcula
 *  en el navegador igual que fecha_inscripcion (ver utils/fechaLocal.ts), nunca la pone el backend.
 *  observacion es opcional: null si el usuario no escribió ningún motivo. */
export interface DatosCambioSeccion {
  id_inscripcion: number;
  id_grado_seccion: number;
  observacion: string | null;
  fecha_traslado: string;
}

/** Forma que expone GET /inscripciones/:id/traslados: historial de cambios de sección de una
 *  inscripción, más reciente primero. grado_origen/seccion_origen/grado_destino/seccion_destino
 *  vienen de los JOIN que hace el backend contra secciones+grados vía grado_seccion. */
export interface TrasladoInscripcion {
  id_traslado: number;
  grado_origen: string;
  seccion_origen: string;
  grado_destino: string;
  seccion_destino: string;
  observacion: string | null;
  fecha_traslado: string;
}
