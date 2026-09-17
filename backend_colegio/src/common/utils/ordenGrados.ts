// Mismo criterio de orden pedagógico que frontend_colegio/src/views/gestionCalificaciones/ordenGrados.ts
// (Básico → Primaria → Pre-primaria, de grado más alto a más bajo), portado aquí porque el
// reporte de Materias Disponibles arma una tabla por grado en el servidor y necesita el mismo
// orden visual que ya usa el resto de la app, no el orden crudo en que vienen de la BD.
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

function clavesOrdenGrado(grado: GradoOrdenable): [number, number] {
  const nivel = normalizarParaComparar(grado.nivel);
  const nombreGrado = normalizarParaComparar(grado.grado);
  const prioridadNivel = PRIORIDAD_NIVEL[nivel] ?? 99;
  if (nivel === 'pre-primaria') {
    return [prioridadNivel, PRIORIDAD_PREPRIMARIA[nombreGrado] ?? 99];
  }
  return [prioridadNivel, -(ORDEN_NUMERICO[nombreGrado] ?? 0)];
}

export function ordenarGrados<T extends GradoOrdenable>(grados: T[]): T[] {
  return [...grados].sort((a, b) => {
    const [nivelA, gradoA] = clavesOrdenGrado(a);
    const [nivelB, gradoB] = clavesOrdenGrado(b);
    return nivelA - nivelB || gradoA - gradoB;
  });
}
