// Convierte una fecha ISO (YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss...) a DD/MM/YYYY sin usar
// new Date(), para no reinterpretar la fecha con la zona horaria del servidor.
// Cuando mysql2 devuelve una columna DATE, entrega un objeto Date (ya en hora
// local) en lugar de un string: en ese caso se leen sus componentes directos
// sin volver a construir un Date (eso sí reinterpretaría la zona horaria).
export function formatearFecha(fecha: string | Date): string {
  if (!fecha) return '';

  if (fecha instanceof Date) {
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${dia}/${mes}/${fecha.getFullYear()}`;
  }

  const fechaSolo = String(fecha).split('T')[0];
  if (!fechaSolo) return '';

  const [anio, mes, dia] = fechaSolo.split('-');
  if (!anio || !mes || !dia) return '';

  return `${dia}/${mes}/${anio}`;
}
