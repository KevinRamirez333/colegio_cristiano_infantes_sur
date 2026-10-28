import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { formatearFecha } from '@/utils/formatearFecha';
import type { AccionBitacora } from './tipos';

// Cómo se muestra cada acción en la pantalla de Bitácora y en su detalle (una sola
// definición para que la insignia de la tabla y la del modal sean iguales).
export const ETIQUETA_ACCION: Record<AccionBitacora, string> = {
  INSERT: 'Creación',
  UPDATE: 'Modificación',
  DELETE: 'Eliminación',
  ANULACION: 'Anulación',
};

export const CLASE_ACCION: Record<AccionBitacora, string> = {
  INSERT: 'bg-success-subtle text-success',
  UPDATE: 'bg-warning-subtle text-warning-emphasis',
  DELETE: 'bg-danger-subtle text-danger',
  ANULACION: 'bg-secondary-subtle text-secondary-emphasis',
};

/** 'monto_mensual' → 'Monto Mensual': los nombres de campo se guardan tal cual están en la BD. */
export function nombreCampoLegible(campo: string): string {
  return capitalizarTexto(campo.replace(/_/g, ' '));
}

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Lleva un valor guardado en el JSON de la bitácora a texto legible para la persona. */
export function formatearValorBitacora(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (typeof valor === 'number' && (campo.includes('monto') || campo.startsWith('total_'))) return `Q${valor.toFixed(2)}`;
  if (typeof valor === 'string' && FORMATO_FECHA.test(valor)) return formatearFecha(valor);
  if (campo === 'estado' && typeof valor === 'string') return capitalizarTexto(valor);
  if (Array.isArray(valor)) return valor.length === 0 ? '—' : valor.join(', ');
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}
