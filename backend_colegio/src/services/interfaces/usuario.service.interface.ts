import { Usuario } from '../repositories/domain/usuario';
import { PermisoUsuario } from '../repositories/domain/permisoUsuario';
import { Permiso } from '../repositories/domain/permiso';

export interface UsuarioServiceInterface {
  crearUsuario(
    nombre_usuario: string,
    password: string,
    id_empleado: number,
    email: string,
    id_rol: number,
  ): Promise<number>;
  obtenerUsuarios(): Promise<Usuario[]>;
  obtenerUsuarioPorId(id: number): Promise<Usuario | null>;
  usuarioEstaActivo(id: number): Promise<boolean>;
  obtenerUsuarioPorNombre(nombre_usuario: string): Promise<Usuario | null>;
  desactivarUsuario(id: number): Promise<void>;
  activarUsuario(id: number): Promise<void>;
  actualizarNombreUsuario(nombre: string, id: number): Promise<void>;
  actualizarEmailUsuario(email: string, id: number): Promise<void>;
  asignarRolUsuario(id: number, idRol: number): Promise<void>;
  resetPassword(id: number, nuevaPassword: string): Promise<{ message: string }>;
  cambiarPassword(id: number,passwordActual: string, nuevaPassword: string): Promise<{ message: string }>;
  obtenerPermisosEspecialesDeUsuario(id: number): Promise<PermisoUsuario[]>;
  asignarPermisoEspecial(id: number, idPermiso: number, permitido: boolean): Promise<void>;
  desactivarPermisoEspecial(id: number, idPermiso: number): Promise<void>;
  obtenerPermisosEfectivos(id: number): Promise<Permiso[]>;
}
