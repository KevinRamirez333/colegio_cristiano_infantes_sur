// Varios catálogos (grados, materias, libros, uniformes, etc.) guardan su nombre en
// minúsculas en la BD para evitar duplicados por diferencias de mayúsculas/minúsculas:
// esta función solo se usa para mostrarlos con formato en los reportes PDF.
export function capitalizarTexto(valor: string): string {
  return valor
    .trim()
    .split(/\s+/)
    .map(
      (palabra) =>
        palabra.charAt(0).toLocaleUpperCase('es-GT') + palabra.slice(1).toLocaleLowerCase('es-GT'),
    )
    .join(' ');
}
