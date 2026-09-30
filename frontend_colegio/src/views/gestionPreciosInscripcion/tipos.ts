/** Forma que expone GET /precios-inscripcion?id_ciclo=X: una fila por CADA grado activo
 *  (LEFT JOIN contra precios_inscripcion). monto/estado/id_precio_inscripcion vienen null
 *  si todavía no se ha configurado ningún precio para ese grado en este ciclo. */
export interface PrecioInscripcionPorGrado {
  id_precio_inscripcion: number | null;
  id_grado: number;
  grado: string;
  id_ciclo: number;
  monto: number | null;
  // 'activo'/'inactivo' cuando existe fila; null si nunca se configuró. String
  // (no boolean) porque así lo devuelve el backend — MySQL no tiene boolean real.
  estado: 'activo' | 'inactivo' | null;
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
 *  (no por grado): el descuento por pronto pago es compartido por todos los grados.
 *  `existe` distingue "nunca configurado" (valores por defecto) de una configuración
 *  real, para saber si mostrar "Crear descuento" o "Editar descuento". */
export interface DescuentoInscripcion {
  id_ciclo: number;
  fecha_limite: string | null;
  monto_descuento: number;
  existe: boolean;
}

/** Datos que emite CrearDescuentoInscripcion.vue (primera configuración, sin motivo). */
export interface DatosNuevoDescuentoInscripcion {
  fecha_limite: string | null;
  monto_descuento: number;
}

/** Datos que emite EditarDescuentoInscripcion.vue (ya existía, motivo obligatorio). */
export interface DatosEdicionDescuentoInscripcion {
  fecha_limite: string | null;
  monto_descuento: number;
  motivo: string;
}

/** Una modificación registrada al descuento por pronto pago de un ciclo. */
export interface HistorialDescuentoInscripcion {
  id_historial: number;
  usuario: string;
  fecha_limite_anterior: string | null;
  monto_anterior: number;
  fecha_limite_nueva: string | null;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}

/** Ciclo escolar disponible para el selector (GET /ciclo-escolar). */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Datos que emite CrearPrecioInscripcion.vue: un mismo monto para uno o varios grados
 *  (uno solo si es puntual, varios si se aplicó a todo un nivel). El backend compara
 *  contra el precio actual de CADA grado y solo exige/usa `motivo` para los que de
 *  verdad cambian de monto (ver guardarPrecios() en el repositorio); por eso aquí
 *  siempre se manda, sin que el frontend tenga que adivinar si hace falta. */
export interface DatosNuevoPrecioInscripcion {
  idGrados: number[];
  monto: number;
  motivo?: string;
}

/** Datos que emite EditarPrecioInscripcion.vue: siempre un único grado ya existente.
 *  `motivo` solo va presente cuando el monto realmente cambió respecto al precio
 *  original (si no cambió, el backend no exige motivo ni escribe historial). */
export interface DatosEdicionPrecioInscripcion {
  id_grado: number;
  monto: number;
  motivo?: string;
}

/** Una modificación registrada al precio de un grado (solo ediciones, nunca la
 *  creación inicial: no habría "monto anterior" que mostrar). */
export interface HistorialPrecioInscripcion {
  id_historial: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
