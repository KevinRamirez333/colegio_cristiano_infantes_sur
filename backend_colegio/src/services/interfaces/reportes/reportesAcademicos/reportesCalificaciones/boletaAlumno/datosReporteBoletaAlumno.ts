export interface FilaBoletaReporte {
  id_materia: number;
  materia: string;
  bimestre: number;
  nota: number | null;
}

export interface DatosReporteBoletaAlumno {
  alumno: string;
  grado: string;
  seccion: string;
  // Solo el año (ej. 2026), no la descripción completa del ciclo ("Ciclo Escolar 2026"):
  // en el reporte solo hace falta el año.
  anioCiclo: number;
  filas: FilaBoletaReporte[];
}
