// Normaliza para que null, undefined y '' cuenten como "sin valor" y no generen cambios falsos.
function normalizarValor(valor: unknown): unknown {
  return valor === undefined || valor === '' ? null : valor;
}

// Compara el estado anterior de un registro con el nuevo y devuelve SOLO los campos que
// cambiaron, listos para guardarse en datos_anteriores / datos_nuevos de la bitácora.
// Quien llame debe pasar los valores en el mismo tipo (ej. monto con Number() en ambos lados).
export function calcularCambios(anterior: Record<string, unknown>, nuevo: Record<string, unknown>) {
  const datosAnteriores: Record<string, unknown> = {};
  const datosNuevos: Record<string, unknown> = {};

  for (const campo of Object.keys(nuevo)) {
    const valorAnterior = normalizarValor(anterior[campo]);
    const valorNuevo = normalizarValor(nuevo[campo]);
    if (valorAnterior !== valorNuevo) {
      datosAnteriores[campo] = valorAnterior;
      datosNuevos[campo] = valorNuevo;
    }
  }

  return { datosAnteriores, datosNuevos, huboCambios: Object.keys(datosNuevos).length > 0 };
}
