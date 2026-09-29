// La oferta real de una sección dentro de un grado: versionada por ciclo, con su
// propia capacidad. secciones.nombre es solo el catálogo ("A", "B", "C"); esta fila
// es la que dice si ese grado la ofrece este ciclo y con cuánto cupo.
export interface GradoSeccion {
  id_grado_seccion?: number;
  id_grado: number;
  grado?: string;
  nivel?: string;
  id_seccion: number;
  seccion?: string;
  id_ciclo: number;
  capacidad: number;
  estado?: 'activo' | 'inactivo';
  // Inscripciones activas actuales en esta sección (ver SELECT_GRADO_SECCION);
  // capacidad - inscritos = cupo disponible.
  inscritos?: number;
}
