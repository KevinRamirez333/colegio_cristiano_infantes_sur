// Catálogo puro de nombres ("A", "B", "C"): no vive amarrada a un grado ni tiene
// capacidad propia. Qué grado la ofrece, en qué ciclo y con qué cupo lo resuelve
// grado_seccion (ver domain/gradoSeccion.ts).
export interface Seccion {
  id_seccion?: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}
