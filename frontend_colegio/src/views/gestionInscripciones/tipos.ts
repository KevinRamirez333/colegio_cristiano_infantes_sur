/** Forma que expone GET /inscripciones. alumno/grado/seccion/ciclo vienen de los JOIN
 *  que hace el backend; siempre scopeado al ciclo escolar activo, por eso el ciclo
 *  no se pide en ningún formulario. */
export interface Inscripcion {
  id_inscripcion: number;
  id_alumno: string;
  id_grado_seccion: number;
  alumno: string;
  grado: string;
  nivel: string;
  seccion: string;
  ciclo: string;
  fecha_inscripcion: string;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de alumnos para el buscador de CrearInscripcion (viene de GET /alumnos/selector,
 *  ya filtrado a alumnos activos). */
export interface AlumnoParaInscripcion {
  id_alumno: string;
  nombre: string;
  apellido: string;
}

/** Catálogo de combinaciones grado+sección del ciclo activo para los buscadores (viene
 *  de GET /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre` al
 *  cargarlo). Reemplaza al viejo catálogo de `secciones` planas: ahora una sección solo
 *  existe "para un grado" a través de esta vinculación. id_grado/capacidad/inscritos se
 *  usan para filtrar por el grado pagado y mostrar el cupo disponible en CrearInscripcion.vue. */
export interface SeccionParaInscripcion {
  id_grado_seccion: number;
  id_grado: number;
  grado: string;
  nombre: string;
  capacidad: number;
  inscritos: number;
  estado: 'activo' | 'inactivo';
}

/** Grado pagado en el pago de inscripción activo de un alumno para el ciclo activo (viene
 *  de GET /inscripciones/validar-pago/:idAlumno). null si no tiene ningún pago registrado:
 *  en ese caso no se le puede crear una inscripción (el backend también lo rechaza). `nivel`
 *  es necesario para distinguir grados homónimos entre niveles (ej. "primero" primaria vs.
 *  "primero" básico), igual que en GradoDisponible (ver utils/ordenGrados.ts). */
export type GradoPagado = { id_grado: number; grado: string; nivel: string } | null;

/** Datos que emite el modal de creación (CrearInscripcion.vue). fecha_inscripcion se
 *  calcula en el navegador con la fecha local del usuario (ver utils/fechaLocal.ts),
 *  nunca se le pide al backend. */
export interface DatosNuevaInscripcion {
  id_alumno: string;
  id_grado_seccion: number;
  fecha_inscripcion: string;
  /** Solo cuando la fecha no es hoy (hasta 3 días atrás); queda en la bitácora. */
  motivo_bitacora: string;
}

/** Datos que emite el modal de edición (EditarTrasladoInscripcion.vue). fecha_traslado se calcula
 *  en el navegador igual que fecha_inscripcion (ver utils/fechaLocal.ts), nunca la pone el backend.
 *  motivo es obligatorio: queda en la bitácora y como observación del traslado. */
export interface DatosCambioSeccion {
  id_inscripcion: number;
  id_grado_seccion: number;
  motivo: string;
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
