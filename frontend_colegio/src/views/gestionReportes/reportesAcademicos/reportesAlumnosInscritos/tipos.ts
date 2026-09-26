/** Forma que expone GET /grados, ya normalizada al shape que espera ordenGrados.ts
 *  (grado/nivel, igual que GradoDelUsuarioReporte del reporte de Calificaciones). */
export interface GradoOpcionReporte {
  id_grado: number;
  grado: string;
  nivel: string;
}

/** Catálogo de secciones vinculadas a cada grado en el ciclo activo (GET
 *  /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre`). */
export interface SeccionCatalogoReporte {
  id_grado_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

// idGradoSeccion null = todas las secciones del grado.
export interface FiltrosReporteAlumnosInscritos {
  idGrado: number;
  idGradoSeccion: number | null;
}
