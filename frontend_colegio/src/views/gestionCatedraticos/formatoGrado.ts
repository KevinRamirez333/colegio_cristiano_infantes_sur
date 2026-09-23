import { capitalizarTexto } from '@/utils/capitalizarTexto';

// El nombre del grado solo ("Primero") es ambiguo entre niveles (ej. Primero Básico vs
// Primero Primaria), así que en este módulo siempre se muestra junto a su nivel.
export function etiquetaGrado(grado: { nombre: string; nivel: string }): string {
  return `${capitalizarTexto(grado.nombre)} - ${capitalizarTexto(grado.nivel)}`;
}
