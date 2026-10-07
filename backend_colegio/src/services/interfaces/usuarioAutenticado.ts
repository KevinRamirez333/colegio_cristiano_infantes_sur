// Datos del usuario que inició sesión. Es exactamente lo que se guarda dentro del token JWT
// al firmarlo (autenticacion.service.ts) y lo que queda disponible en `req.usuario` después
// de que verificarToken (autenticacion.middleware.ts) valida el token en cada petición.
export interface UsuarioAutenticado {
  id_usuario: number;
  id_empleado: number;
  usuario: string;
  rol: string | null;
  nombre_empleado: string | null;
  apellido_empleado: string | null;
}
