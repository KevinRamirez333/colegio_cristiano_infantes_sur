import { Response } from 'express';
import { esErrorInterno, mensajeSeguro } from '../utils/mensajeSeguro';
import { ErrorHttp } from './errorHttp';

// Traduce el error capturado en un controlador a la respuesta HTTP que le corresponde:
//  - ErrorHttp (tipado): su propio código y mensaje.
//  - Duplicado de MySQL (ER_DUP_ENTRY): 409.
//  - Error interno (MySQL o fallo de código): 500 con el mensaje genérico; el detalle queda en el log.
//  - Cualquier otro Error de negocio sin tipar: 400, como hasta ahora.
// Siempre responde { message }, el campo que lee el frontend.
export function responderError(res: Response, error: unknown, mensajePorDefecto: string): void {
  // Si ya se empezó a enviar la respuesta (ej. un PDF a medias) no se puede cambiar el código.
  if (res.headersSent) {
    return;
  }
  if (error instanceof ErrorHttp) {
    res.status(error.estado).send({ message: error.message });
    return;
  }
  if ((error as { code?: string })?.code === 'ER_DUP_ENTRY') {
    res.status(409).send({ message: mensajePorDefecto });
    return;
  }
  const mensaje = mensajeSeguro(error, mensajePorDefecto);
  res.status(esErrorInterno(error) ? 500 : 400).send({ message: mensaje });
}
