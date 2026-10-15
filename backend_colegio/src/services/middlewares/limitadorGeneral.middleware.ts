import { Request } from 'express';
import rateLimit, { RateLimitInfo } from 'express-rate-limit';
import { logger } from '../../logs/logger';

// Límite general de solicitudes por IP para toda la API (ver R-14). A diferencia de
// limitadorInicioSesion, que solo protege /login, este frena el abuso masivo (scripts,
// saturación) contra cualquier otra ruta. El límite es holgado a propósito: varias
// computadoras del colegio pueden compartir la misma IP pública y una sola pantalla
// hace varias peticiones, así que un usuario normal nunca debería alcanzarlo.
// Se puede ajustar con LIMITE_SOLICITUDES_POR_MINUTO sin tocar el código.
const limitePorMinuto = Number(process.env.LIMITE_SOLICITUDES_POR_MINUTO) || 300;

export const limitadorGeneral = rateLimit({
  windowMs: 60 * 1000,
  limit: limitePorMinuto,
  handler: (peticion, respuesta, _siguiente, opciones) => {
    const { used, limit } = (peticion as Request & { rateLimit: RateLimitInfo }).rateLimit;
    // Se registra solo al cruzar el límite, no en cada solicitud rechazada posterior,
    // para que un ataque no llene la bitácora.
    if (used === limit + 1) {
      logger.warn(
        { evento: 'LIMITE_SOLICITUDES', ip: peticion.ip, ruta: peticion.path, limite: limit },
        'IP superó el límite general de solicitudes',
      );
    }
    respuesta.status(opciones.statusCode).send(opciones.message);
  },
  // Mismo formato { message } que usa el resto de respuestas de error del backend.
  message: { message: 'Demasiadas solicitudes. Intente nuevamente en un momento.' },
  standardHeaders: true,
  legacyHeaders: false,
});
