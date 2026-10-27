// Mismo largo que bitacora.motivo (VARCHAR(500)).
const LONGITUD_MAXIMA_MOTIVO_ANULACION = 500;

// Devuelve el motivo ya recortado, o lanza error si falta o es demasiado largo.
export function validarMotivoAnulacion(motivo: string | undefined | null): string {
  const motivoLimpio = motivo?.trim();
  if (!motivoLimpio) {
    throw new Error('Debes indicar el motivo de la anulación');
  }
  if (motivoLimpio.length > LONGITUD_MAXIMA_MOTIVO_ANULACION) {
    throw new Error(`El motivo no puede superar los ${LONGITUD_MAXIMA_MOTIVO_ANULACION} caracteres`);
  }
  return motivoLimpio;
}
