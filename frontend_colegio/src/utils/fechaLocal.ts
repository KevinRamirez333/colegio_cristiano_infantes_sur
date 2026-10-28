// Fecha de HOY en la zona horaria local del dispositivo, en formato YYYY-MM-DD
// (el que espera <input type="date"> y el backend). No usar new Date().toISOString():
// convierte a UTC y puede correr la fecha un día si ya es tarde en la noche en la
// zona horaria del usuario.
export function fechaLocalHoy(): string {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

// Fecha de hace `dias` días (en la zona horaria local), en formato YYYY-MM-DD. Sirve para el
// límite mínimo de un <input type="date"> que solo admite unos días de atraso.
export function fechaLocalHaceDias(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

// Fecha Y HORA de AHORA en la zona horaria local del dispositivo, en formato
// 'YYYY-MM-DD HH:mm:ss' (el que espera una columna DATETIME de MySQL). Mismo
// motivo que fechaLocalHoy(): la BD no genera esta fecha (no lleva DEFAULT
// CURRENT_TIMESTAMP), la manda la app — para auditoría (ej. historial de
// cambios de precios/descuentos) donde se necesita también la hora exacta.
export function fechaHoraLocalAhora(): string {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  const horas = String(ahora.getHours()).padStart(2, '0');
  const minutos = String(ahora.getMinutes()).padStart(2, '0');
  const segundos = String(ahora.getSeconds()).padStart(2, '0');
  return `${anio}-${mes}-${dia} ${horas}:${minutos}:${segundos}`;
}
