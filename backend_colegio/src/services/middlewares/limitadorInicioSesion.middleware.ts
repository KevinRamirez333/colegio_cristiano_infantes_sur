import { Request } from 'express';
import rateLimit, { ipKeyGenerator, RateLimitInfo } from 'express-rate-limit';
import { logger } from '../../logs/logger';

// Límite de intentos de inicio de sesión, para frenar ataques de fuerza bruta contra
// /login. La clave combina IP + nombre de usuario (no solo la IP) para que, si varios
// usuarios comparten la misma red (ej. varias computadoras del colegio detrás del mismo
// IP público), solo quede bloqueada la combinación IP+usuario que está fallando y no
// se les impida iniciar sesión a los demás. `ipKeyGenerator` normaliza la IP (en vez de
// usar `req.ip` tal cual) porque una IPv6 se puede escribir de varias formas
// equivalentes, y sin normalizar alguien podría evadir el límite variando el formato.
export const limitadorInicioSesion = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  // Un login exitoso no debe contar como "intento fallido": si no fuera así, un
  // usuario legítimo con varios inicios de sesión seguidos (ej. desde distintas
  // pestañas) podría terminar bloqueándose a sí mismo sin haber fallado nunca.
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => {
    const nombreUsuarioIntentado = String(req.body?.nombre_usuario ?? 'anonimo')
      .toLowerCase()
      .trim();
    // req.ip puede ser undefined si la conexión ya se cerró: se agrupa bajo una IP
    // genérica en vez de fallar.
    return `${ipKeyGenerator(req.ip ?? 'ip-desconocida')}_${nombreUsuarioIntentado}`;
  },
  // handler: función que se ejecuta cuando el usuario ya superó el límite (qué hacer al bloquear).
  handler: (peticion, respuesta, _siguiente, opciones) => {
    const { used, limit } = (peticion as Request & { rateLimit: RateLimitInfo }).rateLimit;
    // Se registra solo al cruzar el límite (intento 6), no en cada reintento posterior.
    if (used === limit + 1) {
      logger.error(
        {
          evento: 'BLOQUEO_LOGIN',
          usuario: String(peticion.body?.nombre_usuario ?? '').slice(0, 50),
          ip: peticion.ip,
          intentos: limit,
        },
        'Usuario bloqueado por múltiples intentos fallidos',
      );
    }
    respuesta.status(opciones.statusCode).send(opciones.message);
  },
  // Mismo formato { message } que usa el resto de respuestas de error del backend,
  // para que el frontend lo lea igual (err.response?.data?.message).
  message: { message: 'Demasiados intentos fallidos. Intente nuevamente en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});
