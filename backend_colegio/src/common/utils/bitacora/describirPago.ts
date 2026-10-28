// Texto de descripcion_resumen de un pago en la bitácora. Una sola definición para que la
// entrada de la creación y la de la anulación del mismo pago se lean igual.
// Ej.: "Pago de libros No. 12 - Juan Pérez - Q350.00 - Ciclo 2026".
export function describirPagoParaBitacora(
  etiqueta: string,
  id: number,
  encargado: string,
  total: number,
  anio: number,
  numeroComprobante?: string | null,
): string {
  const partes = [`${etiqueta} No. ${id}`];
  if (numeroComprobante) {
    partes.push(`Comprobante ${numeroComprobante}`);
  }
  partes.push(encargado, `Q${Number(total).toFixed(2)}`, `Ciclo ${anio}`);
  return partes.join(' - ');
}
