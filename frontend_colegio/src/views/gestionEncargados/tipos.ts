/** Forma que expone GET /encargados. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Encargado {
  id_encargado: number;
  nombre: string;
  apellido: string;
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
  telefono: string;
  direccion: string;
}

/** Datos que emite el modal de edición (EditarEncargado.vue). */
export interface DatosEdicionEncargado {
  id_encargado: number;
  nombre: string;
  apellido: string;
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

/** Forma que expone GET /alumnos (solo lo que necesita el buscador de este módulo). */
export interface AlumnoDisponible {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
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
}
