import { Request } from 'express';
import rateLimit, { ipKeyGenerator, RateLimitInfo } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { logger } from '../../logs/logger';

// Límite general de solicitudes para toda la API (ver R-14). A diferencia de
// limitadorInicioSesion, que solo protege /login, este frena el abuso masivo (scripts,
// saturación) contra cualquier otra ruta. El límite es holgado a propósito: una sola
// pantalla hace varias peticiones, así que un usuario normal nunca debería alcanzarlo.
// Se puede ajustar con LIMITE_SOLICITUDES_POR_MINUTO sin tocar el código.
//
// La clave del contador es el usuario cuando la petición trae un token VÁLIDO (firma y
// vigencia comprobadas, sin consultar la base de datos), y la IP en cualquier otro caso.
// Así las computadoras del colegio, que comparten una IP pública, no se quitan cupo entre
// sí; y como un token falso o vencido cae a la clave por IP, nadie puede evadir el límite
// inventando tokens distintos en cada petición.
const limitePorMinuto = Number(process.env.LIMITE_SOLICITUDES_POR_MINUTO) || 300;

function claveDelLimitador(req: Request): string {
  const encabezado = req.headers['authorization'];
  if (encabezado?.startsWith('Bearer ')) {
    try {
      const datos = jwt.verify(encabezado.substring('Bearer '.length), process.env.JWT_SECRET as string, {
        algorithms: ['HS256'],
      }) as { id_usuario?: number };
      if (datos.id_usuario) {
        return `usuario_${datos.id_usuario}`;
      }
    } catch {
      // Token inválido o vencido: se cuenta por IP, como una petición sin sesión.
    }
  }
  // req.ip puede ser undefined si la conexión ya se cerró.
  return `ip_${ipKeyGenerator(req.ip ?? 'ip-desconocida')}`;
}

export const limitadorGeneral = rateLimit({
  windowMs: 60 * 1000,
  limit: limitePorMinuto,
  keyGenerator: claveDelLimitador,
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
