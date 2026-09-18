export interface EncargadoConAlumnosReporte {
  nombreCompleto: string;
  telefono: string | null;
  direccion: string | null;
  // Nombres completos de los alumnos que tiene a su cargo dentro de esta sección
  // (un mismo encargado puede repetirse en varias secciones si tiene hijos en cada una).
  alumnos: string[];
}

// Una tabla por sección: si se pidió una sección puntual, un único elemento; si se
// pidió "todas las secciones", una por cada sección del grado con al menos un alumno
// inscrito, mismo criterio que TablaSeccionReporteAlumnos. alumnosSinEncargado son los
// alumnos de esa sección sin ningún encargado activo vinculado (no se descartan).
export interface TablaSeccionEncargadosReporte {
  seccion: string;
  encargados: EncargadoConAlumnosReporte[];
  alumnosSinEncargado: string[];
}

export interface DatosReporteEncargadosGrado {
  grado: string;
  anioCiclo: number;
  todasLasSecciones: boolean;
  tablas: TablaSeccionEncargadosReporte[];
}
