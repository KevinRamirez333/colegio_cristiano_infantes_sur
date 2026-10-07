// Es una EXTENSIÓN del tipo `Request` de Express. No crea un tipo nuevo ni reemplaza nada:
// le agrega propiedades al mismo `Request` que ya se importa en los controladores
// (`import { Request, Response } from 'express'`).

// ¿Para qué sirve?
// Express, por sí solo, no sabe qué usuario hizo la petición ni conoce el contenedor
// de dependencias. En tiempo de ejecución esos datos SÍ se agregan al `req` (los ponen
// verificarToken y awilix-express), pero TypeScript no se entera y marcaría error al
// escribir `req.usuario`. Este archivo le "avisa" a TypeScript que esas propiedades existen.

// ¿Es un tipo distinto para rutas autenticadas?
// No. `usuario` es opcional (`?`) porque en la ruta pública /login el token no existe.
// En las rutas protegidas siempre está lleno, ya que app.ts ejecuta verificarToken antes
// de llegar a cualquier controlador; por eso los controladores usan `req.usuario!`.
import type { AwilixContainer } from 'awilix';
import type { UsuarioAutenticado } from '../../services/interfaces/usuarioAutenticado';

declare global {
  namespace Express {
    interface Request {
      // Datos del usuario que inició sesión, tomados del token JWT. Los agrega
      // verificarToken (autenticacion.middleware.ts) después de validar el token.
      // Los middlewares de permisos validan que exista antes de usarlo.
      usuario?: UsuarioAutenticado;
      // Contenedor de dependencias propio de cada petición. Lo agrega el middleware de
      // awilix-express (scopePerRequest) en app.ts; lo usa, por ejemplo, requierePermiso
      // para obtener el servicio de usuarios.
      container: AwilixContainer;
    }
  }
}
