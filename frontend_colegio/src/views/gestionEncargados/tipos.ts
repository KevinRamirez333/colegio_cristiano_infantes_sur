/** Forma que expone GET /encargados. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Encargado {
  id_encargado: number;
  nombre: string;
  apellido: string;
  dpi: string;
  telefono: string | null;
  direccion: string | null;
  estado: 'activo' | 'inactivo';
  /** Nombres de los alumnos vinculados activamente, ya concatenados por el backend (GROUP_CONCAT). null si no tiene ninguno. */
  alumnos: string | null;
}

/** Datos que emite el modal de creación (CrearEncargado.vue). */
export interface DatosNuevoEncargado {
  nombre: string;
  apellido: string;
  dpi: string;
  telefono: string;
  direccion: string;
}

/** Datos que emite el modal de edición (EditarEncargado.vue). */
export interface DatosEdicionEncargado {
  id_encargado: number;
  nombre: string;
  apellido: string;
  dpi: string;
  telefono: string;
  direccion: string;
}

/** Forma que expone GET /encargados/:id/alumnos: alumnos vinculados a un encargado (activos e inactivos). */
export interface AlumnoDeEncargado {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /alumnos/selector (ya viene filtrado a alumnos activos). */
export interface AlumnoDisponible {
  id_alumno: string;
  nombre: string;
  apellido: string;
}

/** Datos que emite AlumnosDeEncargado.vue al vincular un alumno. */
export interface DatosVincularAlumno {
  id_alumno: string;
  id_encargado: number;
}

/** Datos que emite AlumnosDeEncargado.vue al desvincular un alumno (no lo elimina, solo cambia su estado). */
export interface DatosDesvincularAlumno {
  id_alumno: string;
  id_encargado: number;
  motivo: string;
}

/** Forma que expone GET /grados, ya normalizada al shape que espera ordenGrados.ts (igual que en reportesAlumnosInscritos). */
export interface GradoOpcionReporte {
  id_grado: number;
  grado: string;
  nivel: string;
}

/** Catálogo de secciones vinculadas a cada grado en el ciclo activo (GET
 *  /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre`). No es el
 *  listado plano de /secciones (el catálogo de nombres "A"/"B"/"C"). */
export interface SeccionCatalogoReporte {
  id_grado_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal del reporte de encargados (ModalReporteEncargadosGrado.vue). idGradoSeccion null = todas las secciones del grado. */
export interface FiltrosReporteEncargadosGrado {
  idGrado: number;
  idGradoSeccion: number | null;
}
