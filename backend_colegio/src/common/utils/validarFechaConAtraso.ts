import { fechaHoy } from './fechaHoy';
import { validarMotivo } from './validarMotivo';

// Cuántos días hacia atrás se puede registrar un movimiento (para cubrir un registro tardío,
// ej. cobrar el viernes y registrar el lunes). Nunca se admite una fecha futura.
export const DIAS_MAXIMOS_HACIA_ATRAS = 3;

// Resta días a una fecha 'YYYY-MM-DD' sin depender de la zona horaria del servidor.
function restarDias(fecha: string, dias: number): string {
  const resultado = new Date(`${fecha}T00:00:00Z`);
  resultado.setUTCDate(resultado.getUTCDate() - dias);
  return resultado.toISOString().slice(0, 10);
}

// Valida la fecha de un registro: formato válido, no futura y con máximo
// DIAS_MAXIMOS_HACIA_ATRAS días de atraso. `sujeto` es lo que se registra, en minúsculas y
// sin artículo (ej. 'pago', 'adelanto'), y se usa en los mensajes de error; `genero` ('f' para
// sujetos femeninos como 'asignación') ajusta el artículo. Devuelve null si
// la fecha es hoy; si no, exige el motivo y lo devuelve ya recortado, para guardarlo en la
// bitácora.
export function validarFechaConAtraso(
  fecha: string,
  motivoBitacora: string | undefined | null,
  sujeto: string,
  genero: 'm' | 'f' = 'm',
): string | null {
  const hoy = fechaHoy();
  const el = genero === 'f' ? 'la' : 'el';
  const delSujeto = genero === 'f' ? 'de la' : 'del';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error(`La fecha ${delSujeto} ${sujeto} no es válida`);
  }
  if (fecha > hoy) {
    throw new Error(`La fecha ${delSujeto} ${sujeto} no puede ser futura`);
  }
  if (fecha < restarDias(hoy, DIAS_MAXIMOS_HACIA_ATRAS)) {
    throw new Error(`La fecha ${delSujeto} ${sujeto} no puede ser anterior a ${DIAS_MAXIMOS_HACIA_ATRAS} días`);
  }
  if (fecha === hoy) {
    return null;
  }
  return validarMotivo(
    motivoBitacora,
    `Debes indicar el motivo para registrar ${el} ${sujeto} con una fecha distinta a hoy`,
  );
}
