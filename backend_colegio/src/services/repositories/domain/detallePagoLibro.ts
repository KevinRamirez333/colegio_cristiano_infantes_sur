export interface DetallePagoLibro {
  id_detalle?: number;
  id_pago_libro?: number;
  id_alumno: string;
  tipo: 'libro' | 'paquete';
  id_libro?: number | null;
  id_paquete?: number | null;
  precio_unitario?: number;
  subtotal?: number;
  alumno?: string;
  // Nombre a mostrar: nombre del libro si tipo='libro', nombre del paquete si tipo='paquete'.
  nombre?: string;
}
