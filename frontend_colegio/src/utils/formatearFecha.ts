// Convierte una fecha ISO (YYYY-MM-DD o YYYY-MM-DDTHH:mm:ss...) al formato DD/MM/YYYY para mostrar en tablas.
export function formatearFecha(fecha: string) {
  if (!fecha) return '';

  const fechaSolo = String(fecha).split('T')[0];
  if (!fechaSolo) return '';

  const [anio, mes, dia] = fechaSolo.split('-');
  if (!anio || !mes || !dia) return '';

  return `${dia}/${mes}/${anio}`;
}
