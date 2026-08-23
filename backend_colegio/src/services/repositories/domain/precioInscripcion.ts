export interface PrecioInscripcionGrado {
  // null cuando nunca se ha configurado un precio para ese grado+ciclo (no hay
  // fila en precios_inscripcion); es la PK real de la tabla, se usa para
  // activar/desactivar (PATCH /precios-inscripcion/:id/estado).
  id_precio_inscripcion: number | null;
  id_grado: number;
  grado: string;
  id_ciclo: number;
  monto: number | null;
  // null cuando nunca se ha configurado (no hay fila); 'activo'/'inactivo' cuando sí existe.
  estado: 'activo' | 'inactivo' | null;
}

// Auditoría: solo existe una fila aquí cuando se EDITA un precio ya existente
// (crear uno por primera vez no genera historial, no hay "valor anterior").
export interface HistorialPrecioInscripcion {
  id_historial: number;
  id_precio_inscripcion: number;
  id_usuario: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
