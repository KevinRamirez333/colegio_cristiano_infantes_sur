/** Forma que expone GET /precios-inscripcion?id_ciclo=X: una fila por CADA grado activo
 *  (LEFT JOIN contra precios_inscripcion), monto viene null si todavía no se ha configurado. */
export interface PrecioInscripcionPorGrado {
  id_grado: number;
  grado: string;
  id_ciclo: number;
  monto: number | null;
}

/** Catálogo de grados activos (GET /grados). Trae id_nivel/nivel, que el endpoint de
 *  precios no expone, para poder agrupar/filtrar por nivel en el modal de creación. */
export interface GradoConNivel {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
  nivel: string;
}

/** Nivel educativo disponible para "aplicar a todo un nivel" (derivado de GradoConNivel). */
export interface NivelOpcion {
  id_nivel: number;
  nombre: string;
}

/** Forma que expone GET /descuento-inscripcion?id_ciclo=X. Es UNA sola fila por ciclo
 *  (no por grado): el descuento por pronto pago es compartido por todos los grados. */
export interface DescuentoInscripcion {
  id_ciclo: number;
  fecha_limite: string | null;
  monto_descuento: number;
}

/** Datos que emite ConfigurarDescuentoInscripcion.vue. */
export interface DatosDescuentoInscripcion {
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

/** Datos que emite CrearPrecioInscripcion.vue: una línea por cada grado a guardar
 *  (una sola si es un grado puntual, varias si se aplicó a todo un nivel). */
export interface DatosNuevoPrecioInscripcion {
  lineas: { id_grado: number; monto: number }[];
}

/** Datos que emite EditarPrecioInscripcion.vue: siempre un único grado. */
export interface DatosEdicionPrecioInscripcion {
  id_grado: number;
  monto: number;
}
