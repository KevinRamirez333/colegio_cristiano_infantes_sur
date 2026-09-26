/** Forma que expone GET /calificaciones/mis-grados (ya usado por Gestión de
 *  Calificaciones): para ADMINISTRADOR, una fila por grado activo sin sección; para
 *  catedrático, una fila por cada combinación grado+sección de sus asignaciones. */
export interface GradoDelUsuarioReporte {
  id_grado: number;
  grado: string;
  nivel: string;
  id_grado_seccion?: number;
  seccion?: string;
}

/** Catálogo de secciones vinculadas a cada grado en el ciclo activo (GET
 *  /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre`), solo para
 *  poblar el selector de Sección cuando el usuario es ADMINISTRADOR. No es el listado
 *  plano de /secciones (el catálogo de nombres "A"/"B"/"C"). */
export interface SeccionCatalogoReporte {
  id_grado_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /calificaciones/reportes/alumnos: catálogo del buscador
 *  flotante del reporte "por estudiante". */
export interface AlumnoCatalogoReporte {
  id_inscripcion: number;
  alumno: string;
  grado: string;
  seccion: string;
}

export type FiltrosReporteCalificaciones =
  | { modo: 'estudiante'; idInscripcion: number }
  | { modo: 'grado'; idGradoSeccion: number; bimestre: number | null };
