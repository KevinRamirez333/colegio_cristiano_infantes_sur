// idGrado/idSeccion solo aplican con tipo 'grado' (idSeccion null = todas las secciones
// del grado); idDocente solo aplica con tipo 'docente'.
export interface FiltroReporteHorarios {
  tipo: 'grado' | 'docente';
  idGrado: number | null;
  idSeccion: number | null;
  idDocente: number | null;
}

export interface CeldaHorarioReporte {
  dia: string;
  horaInicio: string;
  horaFin: string;
  materia: string;
  // Tipo 'grado': nombre del catedrático (para distinguir quién da cada curso entre
  // secciones distintas del mismo grado). Tipo 'docente': "Grado - Sección" (para
  // distinguir dónde da clase el docente en cada franja, ya que se mueve de curso).
  detalle: string;
}

// Una tabla (cuadrícula semanal) por sección cuando tipo es 'grado' con "todas las
// secciones" (solo se listan las secciones que realmente tienen horario asignado);
// un único elemento con titulo vacío cuando tipo es 'grado' con sección puntual, o
// cuando tipo es 'docente' (ese dato ya sale en el encabezado del PDF).
export interface TablaHorarioReporte {
  titulo: string;
  celdas: CeldaHorarioReporte[];
}

export interface DatosReporteHorarios {
  tipo: 'grado' | 'docente';
  grado: string | null;
  docente: string | null;
  tablas: TablaHorarioReporte[];
}
