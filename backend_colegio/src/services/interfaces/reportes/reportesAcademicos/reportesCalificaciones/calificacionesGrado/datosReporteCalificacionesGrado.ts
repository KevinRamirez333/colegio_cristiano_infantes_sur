export interface MateriaReporteGrado {
  id_materia: number;
  materia: string;
}

// valoresPorMateria: si se pidió un bimestre específico, la nota de esa materia en ese
// bimestre; si se pidió "todos", el promedio de esa materia entre los bimestres que el
// alumno ya tenga registrados (null si no tiene ninguna nota de esa materia todavía).
export interface AlumnoReporteGrado {
  alumno: string;
  valoresPorMateria: Record<number, number | null>;
  promedioGeneral: number | null;
}

export interface DatosReporteCalificacionesGrado {
  grado: string;
  seccion: string;
  anioCiclo: number;
  bimestre: number | null;
  materias: MateriaReporteGrado[];
  alumnos: AlumnoReporteGrado[];
}
