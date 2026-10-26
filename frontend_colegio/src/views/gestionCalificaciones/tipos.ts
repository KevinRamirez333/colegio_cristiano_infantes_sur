/** Forma que expone GET /calificaciones/mis-grados: las combinaciones grado+sección donde
 *  el usuario logueado puede capturar notas. Si es ADMINISTRADOR, una fila por grado activo
 *  sin sección (sin restricción, ve todas las secciones de ese grado). Si es catedrático,
 *  una fila por cada combinación grado+sección de sus asignaciones activas del ciclo (puede
 *  dar clase en una sección de un grado y no en otra del mismo grado). */
export interface GradoDelUsuario {
  id_grado: number;
  grado: string;
  nivel: string;
  id_grado_seccion?: number;
  seccion?: string;
}

/** Catálogo de secciones vinculadas a cada grado en el ciclo activo (GET
 *  /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre`), usado solo
 *  para poblar el selector de Sección cuando el usuario es ADMINISTRADOR (sin restricción
 *  de asignación, ve todas las secciones activas del grado elegido). No es el listado
 *  plano de /secciones (el catálogo de nombres "A"/"B"/"C"). */
export interface SeccionCatalogo {
  id_grado_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /calificaciones/grado/:idGrado/alumnos: alumnos inscritos activos
 *  de ese grado, ya acotados a las secciones donde el usuario tiene asignación (si aplica). */
export interface AlumnoDeGrado {
  id_inscripcion: number;
  alumno: string;
  seccion: string;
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
  notas: { id_materia: number; nota: number; motivo?: string }[];
}

/** Forma que expone GET /calificaciones/inscripcion/:id: una fila por cada
 *  combinación materia/bimestre del grado del alumno. */
export interface FilaBoleta {
  id_materia: number;
  materia: string;
  bimestre: number;
  nota: number | null;
}
