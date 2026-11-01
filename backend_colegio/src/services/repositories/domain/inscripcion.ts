export interface Inscripcion {
  id_inscripcion?: number;
  id_alumno: string;
  id_grado_seccion: number;
  fecha_inscripcion?: string;
  estado?: 'activo' | 'inactivo';
  alumno?: string;
  id_grado?: number;
  grado?: string;
  nivel?: string;
  seccion?: string;
  // El ciclo ya no es columna propia de inscripciones: se deriva vía JOIN a
  // través de grado_seccion (id_grado_seccion -> id_ciclo).
  id_ciclo?: number;
  ciclo?: string;
  anio_ciclo?: number;
}
