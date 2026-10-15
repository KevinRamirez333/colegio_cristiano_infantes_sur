import { Usuario } from './domain/usuario';
import { PermisoUsuario } from './domain/permisoUsuario';

export interface UsuarioRepository {
  crear(usuario: Usuario): Promise<number>;
  obtenerUsuarios(): Promise<Usuario[]>;
  obtenerUsuarioPorId(id: number): Promise<Usuario | null>;
  usuarioEstaActivo(id: number): Promise<boolean>;
  obtenerUsuarioPorNombre(nombre_usuario: string): Promise<Usuario | null>;
  obtenerUsuarioPorEmail(email: string): Promise<Usuario | null>;
  obtenerUsuarioPorEmpleado(idEmpleado: number): Promise<Usuario | null>;
  desactivarUsuario(id: number): Promise<void>;
  activarUsuario(id: number): Promise<void>;
  actualizarNombreUsuario(nombre:string, id: number): Promise<void>;
  actualizarEmailUsuario(email: string, id: number): Promise<void>;
  asignarRolUsuario(id: number, idRol: number): Promise<void>;
  resetPassword(id: number, passwordHash: string): Promise<void>;
  actualizarPassword(id: number, passwordHash: string): Promise<void>;
  obtenerPasswordHashPorId(id: number): Promise<string | null>;
  obtenerPermisosEspecialesDeUsuario(id: number): Promise<PermisoUsuario[]>;
  asignarPermisoEspecial(id: number, idPermiso: number, permitido: boolean): Promise<void>;
  desactivarPermisoEspecial(id: number, idPermiso: number): Promise<void>;
}
