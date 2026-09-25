export interface DetallePagoInscripcion {
  id_detalle?: number;
  id_pago?: number;
  id_alumno: string;
  id_grado: number;
  monto_base?: number;
  desc_pronto_pago?: number;
  // Descuento manual adicional (ej. hermanos, caso especial), decidido caso por caso
  // por quien cobra. Se suma al descuento por pronto pago, no lo reemplaza.
  descuento_adicional?: number;
  motivo_descuento?: string | null;
  subtotal?: number;
  alumno?: string;
  grado?: string;
}
