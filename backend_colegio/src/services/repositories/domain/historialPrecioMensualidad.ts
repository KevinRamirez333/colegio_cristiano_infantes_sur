// Auditoría: solo existe una fila aquí cuando se EDITA el monto_mensual de un
// nivel educativo ya existente (crear el nivel o editar solo el nombre no genera historial).
export interface HistorialPrecioMensualidad {
  id_historial: number;
  id_nivel: number;
  id_usuario: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
