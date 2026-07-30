/** Forma que expone GET /alumnos. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Alumno {
  id_alumno: string;
  nombre: string;
  apellido: string;
  cui: string | null;
  fecha_nacimiento: string | null;
  genero: 'M' | 'F' | null;
  direccion: string | null;
  estado: 'activo' | 'inactivo';
  /** Nombres de los encargados vinculados activamente, ya concatenados por el backend (GROUP_CONCAT). null si no tiene ninguno. */
  encargados: string | null;
}

/** Datos que emite el modal de creación (CrearAlumno.vue). */
export interface DatosNuevoAlumno {
  id_alumno: string;
  nombre: string;
  apellido: string;
  cui: string;
  fecha_nacimiento: string;
  genero: 'M' | 'F' | '';
  direccion: string;
}

/** Datos que emite el modal de edición (EditarAlumno.vue). */
export interface DatosEdicionAlumno {
  id_alumno: string;
  nombre: string;
  apellido: string;
  cui: string;
  fecha_nacimiento: string;
  genero: 'M' | 'F' | '';
  direccion: string;
}

/** Forma que expone GET /alumnos/:id/encargados: encargados vinculados a un alumno (activos e inactivos). */
export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  telefono: string | null;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /encargados (solo lo que necesita el buscador de este módulo). */
export interface EncargadoDisponible {
  id_encargado: number;
  nombre: string;
  apellido: string;
  telefono: string | null;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite EncargadosDeAlumno.vue al vincular un encargado. */
export interface DatosVincularEncargado {
  id_alumno: string;
  id_encargado: number;
}

/** Datos que emite EncargadosDeAlumno.vue al desvincular un encargado (no lo elimina, solo cambia su estado). */
export interface DatosDesvincularEncargado {
  id_alumno: string;
  id_encargado: number;
}
