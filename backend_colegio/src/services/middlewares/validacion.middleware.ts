import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';

// Revisa el cuerpo de la petición contra una validación (ver common/validaciones/).
// Si no cumple, responde 400 con el primer problema encontrado y no llega al controlador.
// Si cumple, deja en req.body solo los campos esperados ya limpios (ej. sin espacios
// sobrantes), por lo que campos extra enviados por el cliente se descartan.
export function validarCuerpo(validacion: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const resultado = validacion.safeParse(req.body);
    if (!resultado.success) {
      res.status(400).send({ message: resultado.error.issues[0]?.message ?? 'Datos inválidos' });
      return;
    }
    req.body = resultado.data;
    next();
  };
}

// Igual que validarCuerpo pero para los parámetros de la ruta (ej. ":id").
// No reemplaza req.params: los controladores siguen convirtiendo el id con Number().
export function validarParametros(validacion: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const resultado = validacion.safeParse(req.params);
    if (!resultado.success) {
      res.status(400).send({ message: 'El identificador de la ruta no es válido' });
      return;
    }
    next();
  };
}
