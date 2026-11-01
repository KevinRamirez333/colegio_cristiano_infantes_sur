import { ErrorHttp } from './errorHttp';

// La acción choca con el estado actual: valor duplicado, registro ya anulado, etc. (409).
export class ErrorConflicto extends ErrorHttp {
  constructor(mensaje: string) {
    super(mensaje, 409);
  }
}
