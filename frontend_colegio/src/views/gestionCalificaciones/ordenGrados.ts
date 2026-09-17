import { capitalizarTexto } from '@/utils/capitalizarTexto';

// Quita tildes/puntos sueltos para comparar sin depender de cómo haya quedado escrito el
// dato semilla (ej. "segundo.", "pre-primaria." con punto final, "básico" con o sin tilde).
function normalizarParaComparar(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .replace(/\.$/, '')
    .replace(/[áàäâ]/g, 'a')
    .replace(/[éèëê]/g, 'e')
    .replace(/[íìïî]/g, 'i')
    .replace(/[óòöô]/g, 'o')
    .replace(/[úùüû]/g, 'u');
}

// Orden pedido: de mayor a menor nivel académico (Básico → Primaria → Preparatoria →
// Kinder → Pre-kinder), y dentro de Básico/Primaria, de grado más alto a más bajo
// (ej. Tercero Básico antes que Primero Básico). No es un orden alfabético ni por id,
// así que se arma a mano — no viene así de la BD.
const PRIORIDAD_NIVEL: Record<string, number> = {
  basico: 0,
  primaria: 1,
  'pre-primaria': 2,
};

const ORDEN_NUMERICO: Record<string, number> = {
  primero: 1,
  segundo: 2,
  tercero: 3,
  cuarto: 4,
  quinto: 5,
  sexto: 6,
};

const PRIORIDAD_PREPRIMARIA: Record<string, number> = {
  preparatoria: 0,
  kinder: 1,
  'pre-kinder': 2,
  prekinder: 2,
};

export interface GradoOrdenable {
  grado: string;
  nivel: string;
}

export function clavesOrdenGrado(grado: GradoOrdenable): [number, number] {
  const nivel = normalizarParaComparar(grado.nivel);
  const nombreGrado = normalizarParaComparar(grado.grado);
  const prioridadNivel = PRIORIDAD_NIVEL[nivel] ?? 99;
  if (nivel === 'pre-primaria') {
    return [prioridadNivel, PRIORIDAD_PREPRIMARIA[nombreGrado] ?? 99];
  }
  // Negativo: los grados numerados se ordenan descendente (6°, 5°, 4°... en vez de 1°, 2°...).
  return [prioridadNivel, -(ORDEN_NUMERICO[nombreGrado] ?? 0)];
}

export function ordenarGrados<T extends GradoOrdenable>(grados: T[]): T[] {
  return [...grados].sort((a, b) => {
    const [nivelA, gradoA] = clavesOrdenGrado(a);
    const [nivelB, gradoB] = clavesOrdenGrado(b);
    return nivelA - nivelB || gradoA - gradoB;
  });
}

export function etiquetaGrado(grado: GradoOrdenable): string {
  return `${capitalizarTexto(grado.grado)} - ${capitalizarTexto(grado.nivel)}`;
}
