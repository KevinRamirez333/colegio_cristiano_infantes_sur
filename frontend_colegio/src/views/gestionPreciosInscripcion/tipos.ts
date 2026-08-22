/** Forma que expone GET /precios-inscripcion?id_ciclo=X: una fila por CADA grado activo
 *  (LEFT JOIN contra precios_inscripcion), monto viene null si todavía no se ha configurado. */
export interface PrecioInscripcionPorGrado {
  id_grado: number;
  grado: string;
  id_ciclo: number;
  monto: number | null;
}

/** Catálogo de grados activos (GET /grados), usado solo para conocer el id_nivel de cada
 *  grado y así poder ofrecer "aplicar el mismo precio a todo el nivel" — el endpoint de
 *  precios no expone id_nivel. */
export interface GradoConNivel {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
  nivel: string;
}

/** Forma que expone GET /descuento-inscripcion?id_ciclo=X. */
export interface DescuentoInscripcion {
  id_ciclo: number;
  fecha_limite: string | null;
  monto_descuento: number;
}

/** Ciclo escolar disponible para el selector (GET /ciclo-escolar). */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}
