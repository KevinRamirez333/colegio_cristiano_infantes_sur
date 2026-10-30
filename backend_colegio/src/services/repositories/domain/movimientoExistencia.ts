// Un movimiento de inventario ajusta la existencia sumando (entrada) o restando (salida) una
// cantidad. Lo usan Existencias de Uniformes y Existencias de Libros.
export type TipoMovimientoExistencia = 'entrada' | 'salida';

export const TIPOS_MOVIMIENTO_EXISTENCIA: readonly TipoMovimientoExistencia[] = ['entrada', 'salida'];
