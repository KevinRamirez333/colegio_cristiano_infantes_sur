/** Forma que expone GET /horarios. catedratico/materia/grado/seccion vienen de los
 *  JOIN que hace el backend contra asignaciones_docente (que ya está scopeada al
 *  ciclo escolar activo), así que el ciclo no aparece aquí ni se pide al usuario. */
export interface Horario {
  id_horario: number;
  id_asignacion: number;
  catedratico: string;
  materia: string;
  grado: string;
  nivel: string;
  seccion: string;
  dia: 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes';
  hora_inicio: string;
  hora_fin: string;
  estado: 'activo' | 'inactivo';
}

/** Asignación docente activa (del ciclo activo) que se ofrece para crear un horario;
 *  viene de filtrar GET /asignaciones-docente a estado === 'activo'. */
export interface AsignacionParaHorario {
  id_asignacion: number;
  id_empleado: number;
  catedratico: string;
  materia: string;
  grado: string;
  nivel: string;
  seccion: string;
}

/** Datos que emite el modal de creación (CrearHorario.vue). */
export interface DatosNuevoHorario {
  id_asignacion: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
}

/** Datos que emite el modal de edición (EditarHorario.vue). La asignación (catedrático/
 *  materia/grado/sección) no se edita aquí, solo día y horas — así lo expone el backend. */
export interface DatosEdicionHorario {
  id_horario: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
}

/** Forma que expone GET /grados, ya normalizada al shape que espera ordenGrados.ts. */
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

/** Catálogo de docentes activos (GET /catedraticos/selector), para el modo "por docente" del reporte. */
export interface DocenteOpcionReporte {
  id_empleado: number;
  nombre: string;
  apellido: string;
}

/** Filtros que arma el modal de reporte para GET /horarios/reportes/horario.
 *  tipo 'grado': idGrado requerido, idGradoSeccion null = todas las secciones del grado.
 *  tipo 'docente': idDocente requerido. */
export interface FiltrosReporteHorario {
  tipo: 'grado' | 'docente';
  idGrado: number | null;
  idGradoSeccion: number | null;
  idDocente: number | null;
}
