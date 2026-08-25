/** Elimina cualquier carácter que no sea dígito (bloquea letras y guiones al escribir/pegar). */
export function soloDigitos(valor: string, maxLongitud?: number): string {
  const limpio = valor.replace(/\D/g, '');
  return maxLongitud ? limpio.slice(0, maxLongitud) : limpio;
}


