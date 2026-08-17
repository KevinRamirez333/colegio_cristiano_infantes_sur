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
