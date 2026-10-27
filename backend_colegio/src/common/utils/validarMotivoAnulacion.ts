import { validarMotivo } from './validarMotivo';

// Devuelve el motivo ya recortado, o lanza error si falta o es demasiado largo.
export function validarMotivoAnulacion(motivo: string | undefined | null): string {
  return validarMotivo(motivo, 'Debes indicar el motivo de la anulación');
}
