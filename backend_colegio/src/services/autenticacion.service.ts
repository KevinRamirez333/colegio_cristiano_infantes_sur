import { AutenticacionServiceInterface } from './interfaces/autenticacion.service.interface';
import { UsuarioServiceInterface } from './interfaces/usuario.service.interface';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class AutenticacionService implements AutenticacionServiceInterface {
  constructor(private usuarioService: UsuarioServiceInterface) {}
  async login(
    nombre_usuario: string,
    password: string,
  ): Promise<{ message: string; token: string } | null> {
    if (!nombre_usuario || !password) {
      throw new Error('Usuario y contraseña son requeridos');
    }
    const user = await this.usuarioService.obtenerUsuarioPorNombre(nombre_usuario);
    if (!user) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    if (!user.estado) {
      throw new Error('Usuario inactivo');
    }
    const comparacionpassword = await bcrypt.compare(password, user.password_hash);
    if (!comparacionpassword) {
      throw new Error('Contraseña incorrecta');
    }
    // Generar token. "permisos" se agrega aquí cuando exista ese módulo.
    const token = jwt.sign(
      {
        id_usuario: user.id_usuario,
        id_empleado: user.id_empleado,
        usuario: user.nombre_usuario,
        rol: user.rol ?? null,
        nombre_empleado: user.nombre_empleado ?? null,
        apellido_empleado: user.apellido_empleado ?? null,
      },
      process.env.JWT_SECRET as string,
      { algorithm: 'HS256', expiresIn: Number(process.env.JWT_EXPIRES) },
    );

    return {
      token,
      message: 'Login exitoso',
    };
  }
}
