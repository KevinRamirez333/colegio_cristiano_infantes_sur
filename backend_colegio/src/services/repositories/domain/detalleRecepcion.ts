export interface DetalleRecepcion {
  id_detalle?: number;
  id_recepcion: number;
  id_empleado: number;
  turno: 'entrada' | 'salida' | 'ambos';
  estado?: 'activo' | 'inactivo';
  nombreCatedratico?: string;
  apellidoCatedratico?: string;
}
