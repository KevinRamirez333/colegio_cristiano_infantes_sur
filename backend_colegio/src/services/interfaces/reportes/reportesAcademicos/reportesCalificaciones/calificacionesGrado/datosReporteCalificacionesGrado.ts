export interface MateriaReporteGrado {
  id_materia: number;
  materia: string;
}

// valoresPorMateria: la nota de esa materia en el bimestre de la tabla a la que
// pertenece esta fila (siempre un bimestre concreto, nunca un promedio de varios).
export interface AlumnoReporteGrado {
  alumno: string;
  valoresPorMateria: Record<number, number | null>;
  promedioGeneral: number | null;
}

// Una tabla por bimestre: si se pidió "todos", una por cada bimestre que ya tenga
// alguna nota registrada en la sección (se omiten los que todavía están en blanco, no
// se imprime una tabla vacía); si se pidió un bimestre específico, un único elemento.
export interface TablaBimestreReporteGrado {
  bimestre: number;
  alumnos: AlumnoReporteGrado[];
}

export interface DatosReporteCalificacionesGrado {
  grado: string;
  seccion: string;
  anioCiclo: number;
  materias: MateriaReporteGrado[];
  tablas: TablaBimestreReporteGrado[];
}
