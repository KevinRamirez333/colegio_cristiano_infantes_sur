// Propiedades propias que el backend agrega al Request de Express.
// `usuario` lo pone verificarToken (autenticacion.middleware.ts) con el contenido del JWT
// que firma autenticacion.service.ts; por eso es opcional: solo existe en rutas
// autenticadas, y los middlewares de permisos validan que esté antes de usarlo.
import type { AwilixContainer } from 'awilix';

export interface UsuarioAutenticado {
  id_usuario: number;
  id_empleado: number;
  usuario: string;
  rol: string | null;
  nombre_empleado: string | null;
  apellido_empleado: string | null;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
      // Lo agrega el middleware de awilix-express (scopePerRequest) en app.ts.
      container: AwilixContainer;
    }
  }
}
