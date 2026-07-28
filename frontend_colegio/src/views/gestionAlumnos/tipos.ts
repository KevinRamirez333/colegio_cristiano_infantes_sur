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
