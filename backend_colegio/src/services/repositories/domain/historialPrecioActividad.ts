// Auditoría: solo existe una fila aquí cuando se EDITA el monto de una actividad ya
// existente (crear la actividad o editar nombre/descripción/tipo/fecha/hora sin tocar
// el monto no genera historial). Mismo patrón que historialPrecioLibro.ts.
export interface HistorialPrecioActividad {
  id_historial: number;
  id_actividad: number;
  id_usuario: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
