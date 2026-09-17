export interface Inscripcion {
  id_inscripcion?: number;
  id_alumno: string;
  id_seccion: number;
  id_ciclo?: number;
  fecha_inscripcion?: string;
  estado?: 'activo' | 'inactivo';
  alumno?: string;
  id_grado?: number;
  grado?: string;
  seccion?: string;
  ciclo?: string;
  anio_ciclo?: number;
}
