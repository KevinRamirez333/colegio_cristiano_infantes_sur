export interface DetallePagoUniforme {
  id_detalle?: number;
  id_pago?: number;
  id_uniforme: number;
  id_alumno: string;
  cantidad: number;
  precio_unitario?: number;
  subtotal?: number;
  uniforme?: string;
  alumno?: string;
}
