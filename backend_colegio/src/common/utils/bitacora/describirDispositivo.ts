const LONGITUD_MAXIMA_DISPOSITIVO = 255;

function detectarSistema(agente: string): string {
  if (/Android/.test(agente)) {
    // Ej.: "Linux; Android 12; Redmi Note 11 Build/..." -> "Redmi Note 11".
    const modelo = agente.match(/Android [\d.]+; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/)?.[1]?.trim();
    // Chrome moderno oculta el modelo y manda "K": en ese caso solo se sabe que es Android.
    return modelo && modelo !== 'K' ? modelo : 'Android';
  }
  if (/iPhone/.test(agente)) return 'iPhone';
  if (/iPad/.test(agente)) return 'iPad';
  if (/Windows/.test(agente)) return 'Windows';
  if (/Macintosh|Mac OS X/.test(agente)) return 'Mac';
  if (/CrOS/.test(agente)) return 'Chromebook';
  if (/Linux/.test(agente)) return 'Linux';
  return 'Sistema desconocido';
}

// El orden importa: Edge y Opera también dicen "Chrome" en su User-Agent.
const NAVEGADORES: [RegExp, string][] = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

function detectarNavegador(agente: string): string {
  return NAVEGADORES.find(([patron]) => patron.test(agente))?.[1] ?? 'navegador desconocido';
}

// Convierte el User-Agent en algo legible para la bitácora: "Windows con Chrome",
// "Redmi Note 11 con Chrome".
export function describirDispositivo(agenteUsuario: string | undefined): string {
  if (!agenteUsuario) {
    return 'Dispositivo desconocido';
  }
  return `${detectarSistema(agenteUsuario)} con ${detectarNavegador(agenteUsuario)}`.slice(
    0,
    LONGITUD_MAXIMA_DISPOSITIVO,
  );
}
