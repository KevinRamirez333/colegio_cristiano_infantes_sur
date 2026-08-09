/** Forma que expone GET /asignaciones-docente. catedratico/materia/grado/seccion
 *  vienen de los JOIN que hace el backend. El ciclo escolar lo resuelve el backend
 *  automáticamente (siempre es el ciclo activo), así que no aparece en los formularios. */
export interface AsignacionDocente {
  id_asignacion: number;
  id_empleado: number;
  catedratico: string;
  id_materia: number;
  materia: string;
  id_grado: number;
  grado: string;
  id_seccion: number;
  seccion: string;
  id_ciclo: number;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de catedráticos activos que se ofrece en el buscador. */
export interface CatedraticoDisponible {
  id_empleado: number;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de materias activas que se ofrece en el <select>. */
export interface MateriaDisponible {
  id_materia: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de grados activos que se ofrece en el <select>. */
export interface GradoDisponible {
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Catálogo de secciones activas; el formulario lo filtra en cascada por el grado elegido. */
export interface SeccionDisponible {
  id_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearAsignacionDocente.vue). */
export interface DatosNuevaAsignacion {
  id_empleado: number;
  id_materia: number;
  id_grado: number;
  id_seccion: number;
}

/** Datos que emite el modal de edición (EditarAsignacionDocente.vue). */
export interface DatosEdicionAsignacion {
  id_asignacion: number;
  id_empleado: number;
  id_materia: number;
  id_grado: number;
  id_seccion: number;
}
