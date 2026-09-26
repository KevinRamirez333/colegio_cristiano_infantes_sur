// idGrado/idGradoSeccion solo aplican con tipo 'grado' (idGradoSeccion null = todas las
// secciones del grado); idDocente solo aplica con tipo 'docente'.
export interface FiltroReporteHorarios {
  tipo: 'grado' | 'docente';
  idGrado: number | null;
  idGradoSeccion: number | null;
  idDocente: number | null;
}

export interface CeldaHorarioReporte {
  dia: string;
  horaInicio: string;
  horaFin: string;
  materia: string;
  // Tipo 'grado': nombre del catedrático que da ESA materia puntual — vacío cuando ese
  // catedrático es el "docente titular" de la tabla (da más de 2 materias distintas en
  // esa sección, ver TablaHorarioReporte.docenteTitular), para no repetir su nombre en
  // cada celda; los docentes auxiliares (pocas materias) sí lo llevan. Tipo 'docente':
  // "Grado \"Sección\"" (para distinguir dónde da clase en cada franja, ya que se mueve
  // de curso).
  detalle: string;
}

// Una tabla (cuadrícula semanal) por sección cuando tipo es 'grado' con "todas las
// secciones" (solo se listan las secciones que realmente tienen horario asignado); un
// único elemento cuando tipo es 'grado' con sección puntual, o cuando tipo es 'docente'
// (ahí titulo va vacío porque el docente ya sale en el encabezado del PDF).
export interface TablaHorarioReporte {
  titulo: string;
  // Nombre del catedrático que da más de 2 materias distintas dentro de esta tabla (el
  // "titular" del curso), o null si nadie supera ese umbral. Se muestra una sola vez
  // junto al titulo en vez de repetirse en cada una de sus celdas.
  docenteTitular: string | null;
  celdas: CeldaHorarioReporte[];
}

export interface DatosReporteHorarios {
  tipo: 'grado' | 'docente';
  grado: string | null;
  nivel: string | null;
  docente: string | null;
  tablas: TablaHorarioReporte[];
}
