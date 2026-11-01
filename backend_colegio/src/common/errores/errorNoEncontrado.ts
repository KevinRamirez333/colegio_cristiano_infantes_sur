import { ErrorHttp } from './errorHttp';

// El registro que se pidió no existe (404).
export class ErrorNoEncontrado extends ErrorHttp {
  constructor(mensaje: string) {
    super(mensaje, 404);
  }
}
