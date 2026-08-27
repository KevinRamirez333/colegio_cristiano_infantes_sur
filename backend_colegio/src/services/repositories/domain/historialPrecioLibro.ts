// Auditoría: solo existe una fila aquí cuando se EDITA el monto de un libro ya existente
// (crear el libro o editar nombre/descripción/existencias sin tocar el monto no genera historial).
export interface HistorialPrecioLibro {
  id_historial: number;
  id_libro: number;
  id_usuario: number;
  usuario: string;
  monto_anterior: number;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
