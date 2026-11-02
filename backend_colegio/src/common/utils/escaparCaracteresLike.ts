// Solo afecta a las búsquedas por texto (no es protección contra inyección SQL: eso lo hacen
// los parámetros "?"). Hace que un % o _ escrito por el usuario se busque como texto normal
// y no como comodín del LIKE.
export function escaparCaracteresLike(texto: string): string {
  return texto.replace(/[\\%_]/g, '\\$&');
}
