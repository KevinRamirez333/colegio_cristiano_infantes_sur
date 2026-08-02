/** Forma que expone GET /entregas-documentos. El backend solo hace JOIN con alumnos
 *  (nombre/apellido); el nombre del documento se resuelve en el frontend contra el
 *  catálogo de /documentos ya cargado, no viaja en esta respuesta. */
export interface EntregaDocumento {
  id_entrega: number;
  id_alumno: string;
  id_documento: number;
  id_ciclo: number;
  fecha_entrega: string | null;
  estado: 'pendiente' | 'entregado' | 'incompleto';
  nombre: string;
  apellido: string;
}

/** Alumno tal como lo expone GET /alumnos (solo lo que necesita el buscador de este módulo). */
export interface AlumnoDisponible {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado: 'activo' | 'inactivo';
}

/** Ciclo escolar activo (viene de GET /ciclo-escolar): el id_ciclo de una entrega
 *  no lo elige el usuario, siempre es el ciclo activo al momento de crearla. */
export interface CicloEscolarActivo {
  id_ciclo: number;
  anio: number;
}

/** Datos que emite el modal de creación (CrearEntregaDocumento.vue). */
export interface DatosNuevaEntrega {
  id_alumno: string;
  id_documento: number;
  id_ciclo: number;
  fecha_entrega: string;
}

/** Datos que emite el modal de edición (EditarEntregaDocumento.vue). No incluye id_alumno
 *  ni id_documento: si hay que corregir el alumno o el documento, se anula esta entrega
 *  (fuera de alcance por ahora) y se crea una nueva. */
export interface DatosEdicionEntrega {
  id_entrega: number;
  estado: 'pendiente' | 'entregado' | 'incompleto';
  fecha_entrega: string;
}
