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
  ciclo: string;
  filas: FilaBoletaReporte[];
}
