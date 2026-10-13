import pino from 'pino';

export const logger = pino({
  // level: gravedad mínima que se registra (trace < debug < info < warn < error < fatal).
  level: process.env.LOG_LEVEL ?? 'info',
  // base: datos que pino agrega a cada línea por defecto (pid, hostname); undefined los quita.
  base: undefined,
  // timestamp: formato de la hora; isoTime la escribe como fecha legible en vez de número.
  timestamp: pino.stdTimeFunctions.isoTime,
  // Solo en local (LOG_PRETTY=true): muestra los logs formateados en la terminal.
  ...(process.env.LOG_PRETTY === 'true' && {
    // transport: hacia dónde se envían los logs antes de imprimirse.
    transport: {
      // target: paquete que los formatea.
      target: 'pino-pretty',
      // options: ajustes de ese paquete (colores y formato de fecha).
      options: { colorize: true, translateTime: 'SYS:yyyy-mm-dd HH:MM:ss' },
    },
  }),
});
