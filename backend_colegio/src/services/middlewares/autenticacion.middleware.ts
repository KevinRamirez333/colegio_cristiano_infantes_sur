import jwt from 'jsonwebtoken';

export function verificarToken(req: any, res: any, next: any) {
  const encabezadoAutorizacion = req.headers['authorization'];

  if (!encabezadoAutorizacion || !encabezadoAutorizacion.startsWith('Bearer ')) {
    res.status(401).send({ message: 'Token no proporcionado' });
    return;
  }

  const token = encabezadoAutorizacion.substring('Bearer '.length);

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET as string);
    next();
  } catch {
    res.status(401).send({ message: 'Token inválido o expirado' });
  }
}

