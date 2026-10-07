import { NextFunction, Request, Response } from 'express';
import { UsuarioAutenticado } from '../../common/types/express';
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

