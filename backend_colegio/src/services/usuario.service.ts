import bcrypt from 'bcrypt';
import { UsuarioServiceInterface } from './interfaces/usuario.service.interface';
import { UsuarioRepository } from './repositories/usuario.repository';
import { Usuario } from './repositories/domain/usuario';
import { PermisoUsuario } from './repositories/domain/permisoUsuario';
import { Permiso } from './repositories/domain/permiso';
import { RolService } from './rol.service';
import { EmpleadoServiceInterface } from './interfaces/empleado.service.interface';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import { cacheSesion } from '../common/cache/cacheSesion';

// Formato mínimo pedido: algo@algo, sin espacios. No se usa una librería de
// validación de correos completa a propósito, se mantiene simple.
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+$/;

// Requisito de seguridad: contraseñas cortas son más fáciles de adivinar por fuerza
// bruta, sobre todo ahora que el login también está protegido por un límite de
// intentos (ver limitadorInicioSesion.middleware.ts) en vez de solo confiar en eso.
const LONGITUD_MINIMA_PASSWORD = 12;

export class UsuarioService implements UsuarioServiceInterface {
  constructor(
    private usuarioRepository: UsuarioRepository,
    private rolService: RolService,
    private empleadoService: EmpleadoServiceInterface,
  ) {}

  async crearUsuario(
    nombre_usuario: string,
    password: string,
    id_empleado: number,
    email: string,
    id_rol: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<number> {
    if (!nombre_usuario || !password || !id_empleado || !email || !id_rol) {
      throw new Error('Faltan datos para crear el usuario');
    }
    if (password.length < LONGITUD_MINIMA_PASSWORD) {
      throw new Error(`La contraseña debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres`);
    }
    const emailNormalizado = email.trim().toLowerCase();
    if (!FORMATO_EMAIL.test(emailNormalizado)) {
      throw new Error('El correo electrónico no tiene un formato válido');
    }
    const empleado = await this.empleadoService.obtenerEmpleadoPorId(id_empleado);
    if (!empleado) {
      throw new Error('El empleado seleccionado no existe');
    }
    if (empleado.estado !== 'activo') {
      throw new Error('El empleado seleccionado no está activo');
    }
    const usuarioDelEmpleado = await this.usuarioRepository.obtenerUsuarioPorEmpleado(id_empleado);
    if (usuarioDelEmpleado) {
      throw new ErrorConflicto('Este empleado ya tiene un usuario asignado');
    }
    const usuarioConMismoNombre = await this.usuarioRepository.obtenerUsuarioPorNombre(nombre_usuario);
    if (usuarioConMismoNombre) {
      throw new ErrorConflicto('Ya existe un usuario con ese nombre de usuario');
    }
    const usuarioConMismoEmail = await this.usuarioRepository.obtenerUsuarioPorEmail(emailNormalizado);
    if (usuarioConMismoEmail) {
      throw new ErrorConflicto('Ya existe un usuario con ese correo electrónico');
    }
    const password_hash = await bcrypt.hash(password, 10);

    // El usuario y su rol se crean juntos, en una sola transacción.
    return await this.usuarioRepository.crear(
      {
        id_empleado,
        nombre_usuario,
        password_hash,
        email: emailNormalizado,
      },
      id_rol,
      infoAutor,
    );
  }
  async obtenerUsuarios(): Promise<Usuario[]> {
    return this.usuarioRepository.obtenerUsuarios();
  }
  async obtenerUsuarioPorId(id: number): Promise<Usuario | null> {
    if (!id) {
      throw new Error('El id del usuario es requerido');
    }
    return this.usuarioRepository.obtenerUsuarioPorId(id);
  }
  async usuarioEstaActivo(id: number): Promise<boolean> {
    return this.usuarioRepository.usuarioEstaActivo(id);
  }
  async obtenerUsuarioPorNombre(nombre_usuario: string): Promise<Usuario | null> {
    if (!nombre_usuario) {
      throw new Error('El nombre del usuario es requerido');
    }

    const user = await this.usuarioRepository.obtenerUsuarioPorNombre(nombre_usuario);
    if (!user) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    return user;
  }
  async desactivarUsuario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del usuario es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar al usuario');
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    await this.usuarioRepository.desactivarUsuario(id, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
  async activarUsuario(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del usuario es requerido');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    await this.usuarioRepository.activarUsuario(id, infoAutor);
    cacheSesion.invalidarTodo();
  }
  async actualizarNombreUsuario(nombre: string, id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!nombre || !id) {
      throw new Error('El nombre y el id del usuario son requeridos');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    // Se busca por nombre y se descarta como duplicado si el registro encontrado
    // es el mismo usuario que se está editando (mismo patrón que materia.service.ts).
    const usuarioConMismoNombre = await this.usuarioRepository.obtenerUsuarioPorNombre(nombre);
    if (usuarioConMismoNombre && usuarioConMismoNombre.id_usuario !== id) {
      throw new ErrorConflicto('Ya existe un usuario con ese nombre de usuario');
    }
    await this.usuarioRepository.actualizarNombreUsuario(nombre, id, infoAutor);
  }
  async actualizarEmailUsuario(email: string, id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!email || !id) {
      throw new Error('El correo y el id del usuario son requeridos');
    }
    const emailNormalizado = email.trim().toLowerCase();
    if (!FORMATO_EMAIL.test(emailNormalizado)) {
      throw new Error('El correo electrónico no tiene un formato válido');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    const usuarioConMismoEmail = await this.usuarioRepository.obtenerUsuarioPorEmail(emailNormalizado);
    if (usuarioConMismoEmail && usuarioConMismoEmail.id_usuario !== id) {
      throw new ErrorConflicto('Ya existe un usuario con ese correo electrónico');
    }
    await this.usuarioRepository.actualizarEmailUsuario(emailNormalizado, id, infoAutor);
  }
  async asignarRolUsuario(id: number, idRol: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id || !idRol) {
      throw new Error('El id del usuario y del rol son requeridos');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    // Si el rol no cambia no hay nada que justificar ni que guardar.
    if (usuarioExistente.id_rol === idRol) {
      return;
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para cambiar el rol del usuario');
    await this.usuarioRepository.asignarRolUsuario(id, idRol, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
  //Reinicio de contraseña desde usuario admin
  async resetPassword(id: number, nuevaPassword: string, infoAutor: InfoAutorBitacora, motivo: string) {
    if (nuevaPassword.length < LONGITUD_MINIMA_PASSWORD) {
      throw new Error(`Contraseña debe tener mínimo ${LONGITUD_MINIMA_PASSWORD} caracteres`);
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para restablecer la contraseña');

    const usuarioexiste = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioexiste) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }

    const passwordHash = await bcrypt.hash(nuevaPassword, 10);

    await this.usuarioRepository.resetPassword(id, passwordHash, infoAutor, motivoLimpio);

    return {
      message: 'Contraseña reseteada correctamente',
    };
  }
  async obtenerPermisosEspecialesDeUsuario(id: number): Promise<PermisoUsuario[]> {
    if (!id) {
      throw new Error('El id del usuario es requerido');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    return this.usuarioRepository.obtenerPermisosEspecialesDeUsuario(id);
  }
  async asignarPermisoEspecial(
    id: number,
    idPermiso: number,
    permitido: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    if (!id || !idPermiso) {
      throw new Error('El id del usuario y del permiso son requeridos');
    }
    if (typeof permitido !== 'boolean') {
      throw new Error('El campo permitido debe ser verdadero o falso');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para modificar los permisos del usuario');
    await this.usuarioRepository.asignarPermisoEspecial(id, idPermiso, permitido, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
  async desactivarPermisoEspecial(
    id: number,
    idPermiso: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    if (!id || !idPermiso) {
      throw new Error('El id del usuario y del permiso son requeridos');
    }
    const usuarioExistente = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuarioExistente) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para modificar los permisos del usuario');
    await this.usuarioRepository.desactivarPermisoEspecial(id, idPermiso, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
  // Permisos del rol del usuario, con las excepciones (usuario_permiso) aplicadas encima:
  // una excepción otorgada agrega el permiso aunque el rol no lo tenga, una revocada lo
  // quita aunque el rol sí lo tenga. Una excepción con estado 'inactivo' ya no aplica.
  async obtenerPermisosEfectivos(id: number): Promise<Permiso[]> {
    if (!id) {
      throw new Error('El id del usuario es requerido');
    }
    const usuario = await this.usuarioRepository.obtenerUsuarioPorId(id);
    if (!usuario) {
      throw new ErrorNoEncontrado('Usuario no encontrado');
    }

    const permisosDelRol = usuario.id_rol
      ? await this.rolService.obtenerPermisosDeRol(usuario.id_rol)
      : [];
    const excepciones = await this.usuarioRepository.obtenerPermisosEspecialesDeUsuario(id);

    const permisosPorId = new Map<number, Permiso>(
      permisosDelRol.map((permiso) => [permiso.id_permiso as number, permiso]),
    );

    for (const excepcion of excepciones) {
      if (excepcion.estado === 'inactivo') {
        continue;
      }
      if (excepcion.permitido) {
        permisosPorId.set(excepcion.id_permiso, {
          id_permiso: excepcion.id_permiso,
          codigo: excepcion.codigo,
          modulo: excepcion.modulo,
          accion: excepcion.accion,
          nombre: excepcion.nombre,
          descripcion: excepcion.descripcion ?? '',
          estado: 'activo',
        });
      } else {
        permisosPorId.delete(excepcion.id_permiso);
      }
    }

    return Array.from(permisosPorId.values()).filter((permiso) => permiso.estado === 'activo');
  }
  async cambiarPassword(
  id:number,
  passwordActual:string,
  nuevaPassword:string,
  infoAutor: InfoAutorBitacora,
){

if(nuevaPassword.length < LONGITUD_MINIMA_PASSWORD){
  throw new Error(`La nueva contraseña debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres`)
}

const passwordHashActual = await this.usuarioRepository.obtenerPasswordHashPorId(id)

if(!passwordHashActual){
  throw new ErrorNoEncontrado("Usuario no encontrado")
}

const verificacion = await bcrypt.compare(
  passwordActual,
  passwordHashActual
)

if(!verificacion){
  throw new Error("Contraseña actual incorrecta")
}

const passwordHash = await bcrypt.hash(nuevaPassword,10)

await this.usuarioRepository.actualizarPassword(
  id,
  passwordHash,
  infoAutor,
)

return{
  message:"Contraseña actualizada correctamente"
}

}
}
