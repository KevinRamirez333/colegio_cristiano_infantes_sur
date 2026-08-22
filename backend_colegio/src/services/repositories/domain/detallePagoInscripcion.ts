export interface DetallePagoInscripcion {
  id_detalle?: number;
  id_pago?: number;
  id_alumno: string;
  id_grado: number;
  monto_base?: number;
  descuento?: number;
  subtotal?: number;
  alumno?: string;
  grado?: string;
}
