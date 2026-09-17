export interface AlumnoInscritoReporte {
  id_alumno: string;
  nombreCompleto: string;
  cui: string | null;
  fechaNacimiento: string | Date | null;
  genero: 'M' | 'F' | null;
}

// Una tabla por sección: si se pidió una sección puntual, un único elemento; si se
// pidió "todas las secciones", una por cada sección del grado que tenga al menos un
// alumno inscrito.
export interface TablaSeccionReporteAlumnos {
  seccion: string;
  alumnos: AlumnoInscritoReporte[];
}

export interface DatosReporteAlumnosInscritos {
  grado: string;
  anioCiclo: number;
  todasLasSecciones: boolean;
  tablas: TablaSeccionReporteAlumnos[];
}
