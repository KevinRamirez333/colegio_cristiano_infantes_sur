// Convierte una fecha ISO (YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss...) al formato DD/MM/YYYY para mostrar en tablas.
export function formatearFecha(fecha: string) {
  if (!fecha) return '';

  const fechaSolo = String(fecha).split('T')[0];
  if (!fechaSolo) return '';

  const [anio, mes, dia] = fechaSolo.split('-');
  if (!anio || !mes || !dia) return '';

  return `${dia}/${mes}/${anio}`;
}

// Convierte un DATETIME 'YYYY-MM-DD HH:mm:ss' (formato que devuelve el backend con
// DATE_FORMAT, a propósito en vez de dejar que mysql2 lo convierta a Date/ISO — eso
// reinterpretaría la hora con la zona horaria del servidor) a 'DD/MM/YYYY HH:mm'.
export function formatearFechaHora(fechaHora: string) {
  if (!fechaHora) return '';

  const [parteFecha, parteHora] = String(fechaHora).split(' ');
  if (!parteFecha) return '';

  const fecha = formatearFecha(parteFecha);
  const hora = parteHora ? parteHora.slice(0, 5) : '';
  return hora ? `${fecha} ${hora}` : fecha;
}
