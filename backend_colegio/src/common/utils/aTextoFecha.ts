// Una columna DATE llega de mysql2 como Date (a medianoche local) o, si ya viene del
// frontend, como texto: ambas se llevan a 'YYYY-MM-DD' para poder compararlas.
export function aTextoFecha(valor: string | Date): string {
  if (valor instanceof Date) {
    const mes = String(valor.getMonth() + 1).padStart(2, '0');
    const dia = String(valor.getDate()).padStart(2, '0');
    return `${valor.getFullYear()}-${mes}-${dia}`;
  }
  return String(valor).slice(0, 10);
}
