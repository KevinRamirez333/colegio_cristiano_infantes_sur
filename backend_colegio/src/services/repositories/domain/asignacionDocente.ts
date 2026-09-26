export interface AsignacionDocente {
  id_asignacion?: number;
  id_empleado: number;
  id_materia: number;
  id_grado_seccion: number;
  estado?: 'activo' | 'inactivo';
  catedratico?: string;
  materia?: string;
  id_grado?: number;
  grado?: string;
  nivel?: string;
  seccion?: string;
  // El ciclo ya no es columna propia: se deriva vía JOIN a través de grado_seccion.
  id_ciclo?: number;
}
