/** Forma que expone GET /grados, ya normalizada al shape que espera ordenGrados.ts
 *  (grado/nivel, igual que GradoDelUsuarioReporte del reporte de Calificaciones). */
export interface GradoOpcionReporte {
  id_grado: number;
  grado: string;
  nivel: string;
}

/** Catálogo de secciones activas (GET /secciones). */
export interface SeccionCatalogoReporte {
  id_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

// idSeccion null = todas las secciones del grado.
export interface FiltrosReporteAlumnosInscritos {
  idGrado: number;
  idSeccion: number | null;
}
