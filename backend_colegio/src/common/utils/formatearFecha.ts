// Convierte una fecha ISO (YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss...) a DD/MM/YYYY sin usar
// new Date(), para no reinterpretar la fecha con la zona horaria del servidor.
export function formatearFecha(fecha: string): string {
  if (!fecha) return '';

  const fechaSolo = String(fecha).split('T')[0];
  if (!fechaSolo) return '';

  const [anio, mes, dia] = fechaSolo.split('-');
  if (!anio || !mes || !dia) return '';

  return `${dia}/${mes}/${anio}`;
}
