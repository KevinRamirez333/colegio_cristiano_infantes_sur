import { Request } from 'express';
import { logger } from '../../logs/logger';

// Bitácora de seguridad (R-09): deja en el log quién cambió el acceso (rol, permisos, estado
// o contraseña) de quién, qué
// cambió y desde qué IP. Se llama solo cuando el cambio ya se realizó con éxito.
// "objetivo" es el usuario (o rol) sobre el que se actuó.
export function registrarCambioDeAcceso(
  req: Request,
  accion: string,
  objetivo: { tipo: 'usuario' | 'rol'; id: number },
  detalle?: Record<string, unknown>,
) {
  logger.info(
    {
      evento: 'CAMBIO_DE_ACCESO',
      accion,
      actor: req.usuario?.usuario,
      id_actor: req.usuario?.id_usuario,
      objetivo,
      detalle,
      ip: req.ip,
    },
    'Cambio de acceso realizado',
  );
}
