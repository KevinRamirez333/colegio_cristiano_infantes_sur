/**
 * Forma que expone GET /catedraticos: empleados cuyo cargo corresponde a
 * catedrático, con su estado de vinculación en la tabla catedraticos
 * ('inactivo' si nunca se ha marcado, no solo si se desmarcó).
 */
export interface Catedratico {
  id_empleado: number;
  nombre: string;
  apellido: string;
  dpi: string | null;
  tipo: string;
  cargo: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /catedraticos/:idEmpleado/asignaciones. catedratico/materia/grado/seccion
 *  vienen de los JOIN que hace el backend. El ciclo escolar lo resuelve el backend
 *  automáticamente (siempre es el ciclo activo). */
export interface AsignacionDocente {
  id_asignacion: number;
  id_empleado: number;
  catedratico: string;
  id_materia: number;
  materia: string;
  id_grado_seccion: number;
  id_grado: number;
  grado: string;
  nivel: string;
  seccion: string;
  id_ciclo: number;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de materias (GET /materias/selector, ya filtrado a activas; modo "materia
 *  individual" y "materia en todos los grados"). */
export interface MateriaDisponible {
  id_materia: number;
  nombre: string;
}

/** Catálogo de grados activos, ya mapeado desde GET /grados (que expone `nombre`) al campo
 *  `grado` que usan ordenarGrados()/etiquetaGrado() (ver utils/ordenGrados.ts), igual que en
 *  los demás módulos que ordenan por grado/nivel (ej. GestionHorario.vue). */
export interface GradoDisponible {
  id_grado: number;
  grado: string;
  nivel: string;
}

/** Catálogo de secciones vinculadas a cada grado en el ciclo activo (grado_seccion);
 *  se filtra en cascada por el grado elegido. */
export interface SeccionDisponible {
  id_grado_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Materias que de verdad pertenecen a un grado (GET /grados/:id/materias), para
 *  filtrar el <select> de materia en el modo "materia individual". */
export interface MateriaDeGrado {
  id_materia: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

export interface DatosAsignarIndividual {
  id_materia: number;
  id_grado_seccion: number;
}

export interface DatosAsignarGrado {
  id_grado_seccion: number;
}

export interface DatosAsignarMateria {
  id_materia: number;
}

export interface OmitidaAsignacionMasiva {
  id_materia?: number;
  materia?: string;
  id_grado?: number;
  grado?: string;
  id_seccion?: number;
  seccion?: string;
  motivo: string;
}

export interface ResultadoAsignacionMasiva {
  creadas: number;
  omitidas: OmitidaAsignacionMasiva[];
}
