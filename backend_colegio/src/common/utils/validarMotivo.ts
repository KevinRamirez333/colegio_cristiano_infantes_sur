// Mismo largo que bitacora.motivo (VARCHAR(500)).
const LONGITUD_MAXIMA_MOTIVO = 500;

// Devuelve el motivo ya recortado, o lanza error si falta (con el mensaje que se le pase,
// escrito para el usuario) o es demasiado largo.
export function validarMotivo(motivo: string | undefined | null, mensajeSiFalta: string): string {
  const motivoLimpio = motivo?.trim();
  if (!motivoLimpio) {
    throw new Error(mensajeSiFalta);
  }
  if (motivoLimpio.length > LONGITUD_MAXIMA_MOTIVO) {
    throw new Error(`El motivo no puede superar los ${LONGITUD_MAXIMA_MOTIVO} caracteres`);
  }
  return motivoLimpio;
}
