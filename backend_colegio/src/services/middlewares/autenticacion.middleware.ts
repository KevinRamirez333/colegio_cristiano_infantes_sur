import { NextFunction, Request, Response } from 'express';
import type { UsuarioAutenticado } from '../interfaces/usuarioAutenticado';
// Carga la extensión del Request de Express (agrega req.usuario); solo tipos, no genera código.
import type {} from '../../common/types/peticionAutenticada';
import jwt from 'jsonwebtoken';
import { logger } from '../../logs/logger';
import { cacheSesion } from '../../common/cache/cacheSesion';
import type { UsuarioServiceInterface } from '../interfaces/usuario.service.interface';

export async function verificarToken(req: Request, res: Response, next: NextFunction) {
  const encabezadoAutorizacion = req.headers['authorization'];

  if (!encabezadoAutorizacion || !encabezadoAutorizacion.startsWith('Bearer ')) {
    res.status(401).send({ message: 'Token no proporcionado' });
    return;
  }

  const token = encabezadoAutorizacion.substring('Bearer '.length);

  try {
    // Solo se acepta HS256: evita que un token manipulado declare otro algoritmo (ej. "none").
    // "as unknown as UsuarioAutenticado": le indica a TypeScript que el contenido del token
    // tiene la forma de la interfaz UsuarioAutenticado (solo tipado, no valida nada).
    req.usuario = jwt.verify(token, process.env.JWT_SECRET as string, {
      algorithms: ['HS256'],
    }) as unknown as UsuarioAutenticado;
  } catch {
    res.status(401).send({ message: 'Token inválido o expirado' });
    return;
  }

  // Un token firmado sigue siendo válido hasta que expira, aunque la cuenta se haya
  // desactivado después de iniciar sesión (R-10). Por eso, en cada petición se confirma en
  // la base de datos que la cuenta siga activa.
  // La caché (ver cacheSesion.ts) evita repetir la consulta en cada petición; se borra
  // al instante cuando el sistema desactiva una cuenta, así que R-10 se mantiene.
  try {
    const idUsuario = req.usuario!.id_usuario;
    if (cacheSesion.cuentaActiva(idUsuario)) {
      next();
      return;
    }

    const usuarioService = req.container.resolve('usuarioService') as UsuarioServiceInterface;
    const cuentaActiva = await usuarioService.usuarioEstaActivo(idUsuario);
    if (cuentaActiva) {
      cacheSesion.recordarCuentaActiva(idUsuario);
    }
    if (!cuentaActiva) {
      logger.warn(
        { evento: 'TOKEN_CUENTA_INACTIVA', usuario: req.usuario!.usuario, ip: req.ip },
        'Se usó un token de una cuenta desactivada o inexistente',
      );
      res.status(401).send({ message: 'Token inválido o expirado' });
      return;
    }
    next();
  } catch {
    res.status(500).send({ message: 'Error al validar la sesión del usuario' });
  }
}

