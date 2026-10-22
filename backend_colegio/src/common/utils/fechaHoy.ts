// Fecha de HOY en formato YYYY-MM-DD según la zona horaria de Guatemala. Se fija la zona
// porque el servidor (Render) trabaja en UTC y, pasadas las 18:00 hora local, new Date()
// ya caería en el día siguiente. Sirve para validar que una fecha capturada no sea futura.
export function fechaHoy(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' });
}
