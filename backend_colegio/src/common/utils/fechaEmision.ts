// Fecha y hora en que se genera un reporte o boleta en PDF (R-12).
// Antes la enviaba el cliente (fechaGeneracion en la URL), así que cualquier usuario con
// permiso de reporte podía poner otra fecha en el documento. Ahora la calcula el servidor.
// Se fija la zona horaria de Guatemala porque el servidor (Render) trabaja en UTC y sin
// esto los PDF saldrían con 6 horas de diferencia.
export function fechaEmision(): string {
  return new Date().toLocaleString('es-GT', { timeZone: 'America/Guatemala' });
}
