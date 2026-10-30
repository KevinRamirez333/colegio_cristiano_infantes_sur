/** Forma que expone GET /asignacion-secciones?id_ciclo=X: qué secciones ofrece cada
 *  grado en ese ciclo, con su capacidad. Es la versión "por ciclo" de lo que antes
 *  vivía fijo en secciones.id_grado/capacidad. */
export interface AsignacionSeccion {
  id_grado_seccion: number;
  id_grado: number;
  grado: string;
  nivel: string;
  id_seccion: number;
  seccion: string;
  id_ciclo: number;
  capacidad: number;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de grados (GET /grados/selector, ya filtrado a activos), para el <select>
 *  del modal de creación. Trae id_nivel/nivel (JOIN del backend contra nivel_educativo)
 *  para distinguir grados homónimos entre niveles, igual que el resto de selectores de
 *  grado. */
export interface GradoDisponible {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  nivel: string;
}

/** Catálogo de secciones (GET /secciones/selector, ya filtrado a activas), para el
 *  <select> del modal de creación. */
export interface SeccionDisponible {
  id_seccion: number;
  nombre: string;
}

/** Ciclo escolar disponible para el selector (GET /ciclo-escolar). */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Datos que emite CrearAsignacionSeccion.vue. El ciclo lo decide la pantalla
 *  (el mismo que está elegido en el selector de arriba), no el modal. */
export interface DatosNuevaAsignacionSeccion {
  id_grado: number;
  id_seccion: number;
  capacidad: number;
}

/** Datos que emite EditarCapacidadAsignacionSeccion.vue: solo la capacidad cambia,
 *  grado/sección/ciclo quedan fijos una vez creada la vinculación. */
export interface DatosEdicionCapacidad {
  id_grado_seccion: number;
  capacidad: number;
  motivo: string;
}

/** Forma que expone GET /asignacion-secciones/:id/alumnos: las inscripciones de la sección
 *  (activas e inactivas), con el nombre del alumno ya concatenado por el backend. */
export interface AlumnoDeSeccion {
  id_inscripcion: number;
  id_alumno: string;
  alumno: string;
  fecha_inscripcion: string | null;
  estado: 'activo' | 'inactivo';
}
