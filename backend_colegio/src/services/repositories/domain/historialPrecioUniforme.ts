// Auditoría: solo existe una fila aquí cuando se EDITA el monto de un uniforme ya
// existente (crear el uniforme o editar nombre/descripción/existencias sin tocar el
// monto no genera historial). Mismo patrón que historialPrecioLibro.ts.
export interface HistorialPrecioUniforme {
  id_historial: number;
  id_uniforme: number;
  id_usuario: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
