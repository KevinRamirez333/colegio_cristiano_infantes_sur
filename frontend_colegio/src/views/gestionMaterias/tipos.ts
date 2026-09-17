/** Forma que expone GET /materias. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Materia {
  id_materia: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearMateria.vue). */
export interface DatosNuevaMateria {
  nombre: string;
}

/** Datos que emite el modal de edición (EditarMateria.vue). */
export interface DatosEdicionMateria {
  id_materia: number;
  nombre: string;
}

/** Forma que expone GET /grados, ya normalizada al shape que espera ordenGrados.ts
 *  (grado/nivel, igual que GradoOpcionReporte de reportesAlumnosInscritos). */
export interface GradoOpcionReporte {
  id_grado: number;
  grado: string;
  nivel: string;
}

/** Filtros que arma el modal de reporte para GET /materias/reportes/disponibles.
 *  idGrado null = todos los grados. */
export interface FiltrosReporteMaterias {
  idGrado: number | null;
}
