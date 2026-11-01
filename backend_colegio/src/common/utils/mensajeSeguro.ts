import { logger } from '../../logs/logger';

// Devuelve el mensaje que es seguro mostrarle al cliente (R-06).
//
// Hay dos clases de errores en el sistema:
//  1. Errores de negocio: los servicios lanzan `new Error('El DPI ya está registrado')`.
//     Su mensaje está escrito para el usuario, así que se devuelve tal cual.
//  2. Errores internos: los lanza MySQL (traen SQL y nombres de tablas) o son fallos de
//     programación (ej. "Cannot read properties of undefined"). Su mensaje revela cómo
//     está hecho el sistema, así que se guarda en el log y al cliente solo se le da un
//     mensaje genérico.

// Los errores de MySQL traen siempre estos campos; un Error normal no los tiene.
function esErrorDeBaseDeDatos(error: any): boolean {
  return error?.sqlMessage !== undefined || error?.sqlState !== undefined || error?.errno !== undefined;
}

// TypeError, RangeError, ReferenceError y SyntaxError son clases que ya trae JavaScript
// (no son palabras reservadas). Aparecen cuando el código tiene un fallo, no cuando el
// usuario hizo algo mal, por eso se tratan como internos.
function esErrorDeProgramacion(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    error instanceof RangeError ||
    error instanceof ReferenceError ||
    error instanceof SyntaxError
  );
}

// Un error es interno cuando no es uno de negocio (ver arriba): lo lanzó MySQL, es un fallo de
// programación o no es un Error. El cliente nunca debe ver su mensaje.
export function esErrorInterno(error: unknown): boolean {
  const esErrorDeNegocio =
    error instanceof Error && error.message !== '' && !esErrorDeBaseDeDatos(error) && !esErrorDeProgramacion(error);
  return !esErrorDeNegocio;
}

export function mensajeSeguro(error: unknown, mensajePorDefecto = 'Ocurrió un error inesperado'): string {
  if (!esErrorInterno(error)) {
    return (error as Error).message;
  }

  logger.error({ evento: 'ERROR_INTERNO', err: error }, 'Error interno ocultado al cliente');
  return mensajePorDefecto;
}
