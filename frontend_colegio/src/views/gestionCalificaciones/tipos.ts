/** Catálogo de inscripciones activas para el buscador de alumno (viene de GET
 *  /inscripciones, filtrado a estado 'activo' en el frontend). */
export interface InscripcionParaCalificacion {
  id_inscripcion: number;
  alumno: string;
  grado: string;
  seccion: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /calificaciones/inscripcion/:id/bimestre/:bimestre: una fila
 *  por cada materia del grado del alumno, con su nota en ese bimestre o null si aún
 *  no se ha registrado. */
export interface NotaMateriaPlanilla {
  id_materia: number;
  materia: string;
  nota: number | null;
}

/** Body que espera POST /calificaciones. */
export interface DatosGuardarNotas {
  id_inscripcion: number;
  bimestre: number;
  notas: { id_materia: number; nota: number }[];
}

/** Forma que expone GET /calificaciones/inscripcion/:id: una fila por cada
 *  combinación materia/bimestre del grado del alumno. */
export interface FilaBoleta {
  id_materia: number;
  materia: string;
  bimestre: number;
  nota: number | null;
}
