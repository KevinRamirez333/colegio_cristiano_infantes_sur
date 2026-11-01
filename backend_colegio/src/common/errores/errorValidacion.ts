import { ErrorHttp } from './errorHttp';

// Datos faltantes o inválidos enviados por el usuario (400).
export class ErrorValidacion extends ErrorHttp {
  constructor(mensaje: string) {
    super(mensaje, 400);
  }
}
