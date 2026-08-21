export interface DetallePagoActividad {
  id_detalle?: number;
  id_pago?: number;
  id_actividad: number;
  id_alumno: string;
  precio_unitario?: number;
  subtotal?: number;
  actividad?: string;
  alumno?: string;
}
