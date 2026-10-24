/** Elimina cualquier carácter que no sea dígito (bloquea letras y guiones al escribir/pegar). */
export function soloDigitos(valor: string, maxLongitud?: number): string {
  const limpio = valor.replace(/\D/g, '');
  return maxLongitud ? limpio.slice(0, maxLongitud) : limpio;
}

/** Elimina cualquier carácter que no sea letra (sin tildes ni ñ) o dígito (bloquea espacios, guiones y símbolos al escribir/pegar). */
export function soloAlfanumerico(valor: string, maxLongitud?: number): string {
  const limpio = valor.replace(/[^A-Za-z0-9]/g, '');
  return maxLongitud ? limpio.slice(0, maxLongitud) : limpio;
}

