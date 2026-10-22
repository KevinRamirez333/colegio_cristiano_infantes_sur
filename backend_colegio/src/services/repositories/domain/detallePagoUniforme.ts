export interface DetallePagoUniforme {
  id_detalle?: number;
  id_pago?: number;
  id_uniforme_talla: number;
  id_alumno: string;
  cantidad: number;
  precio_unitario?: number;
  subtotal?: number;
  uniforme?: string;
  talla?: string;
  alumno?: string;
}
