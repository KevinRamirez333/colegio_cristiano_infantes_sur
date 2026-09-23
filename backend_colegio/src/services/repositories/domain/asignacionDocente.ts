export interface AsignacionDocente {
  id_asignacion?: number;
  id_empleado: number;
  id_materia: number;
  id_grado: number;
  id_seccion: number;
  id_ciclo?: number;
  estado?: 'activo' | 'inactivo';
  catedratico?: string;
  materia?: string;
  grado?: string;
  nivel?: string;
  seccion?: string;
}
