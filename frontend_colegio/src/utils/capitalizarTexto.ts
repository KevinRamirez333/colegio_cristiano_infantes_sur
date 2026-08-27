// Capitaliza la primera letra de cada palabra, sin tocar el resto (útil para mostrar
// nombres que en BD se guardan en minúsculas a propósito, ej. grados, materias, para
// evitar duplicados tipo "Primero" vs "primero"). No cambia cómo se guarda, solo cómo se muestra.
//
// No se usa \b\w (límite de palabra): \b en JS solo reconoce [A-Za-z0-9_] como "letra",
// así que trata una tilde como si fuera un separador y detecta un límite de palabra falso
// justo después (ej. "básico" → "BáSico", capitalizando la "s" tras la "á"). En su lugar
// se busca directamente "inicio de texto o espacio/guion, seguido de una letra unicode".
export function capitalizarTexto(texto: string): string {
  return texto.replace(/(^|[\s-])(\p{L})/gu, (_coincidencia, separador, letra) => `${separador}${letra.toUpperCase()}`);
}
