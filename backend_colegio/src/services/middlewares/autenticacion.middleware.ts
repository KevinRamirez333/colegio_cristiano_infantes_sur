import { NextFunction, Request, Response } from 'express';
import type { UsuarioAutenticado } from '../interfaces/usuarioAutenticado';
// Carga la extensión del Request de Express (agrega req.usuario); solo tipos, no genera código.
import type {} from '../../common/types/peticionAutenticada';
import jwt from 'jsonwebtoken';

export function verificarToken(req: Request, res: Response, next: NextFunction) {
  const encabezadoAutorizacion = req.headers['authorization'];

  if (!encabezadoAutorizacion || !encabezadoAutorizacion.startsWith('Bearer ')) {
    res.status(401).send({ message: 'Token no proporcionado' });
    return;
  }

  const token = encabezadoAutorizacion.substring('Bearer '.length);

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET as string) as unknown as UsuarioAutenticado;
    next();
  } catch {
    res.status(401).send({ message: 'Token inválido o expirado' });
  }
}

