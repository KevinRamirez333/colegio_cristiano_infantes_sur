import { Usuario } from './domain/usuario';
import { PermisoUsuario } from './domain/permisoUsuario';
import { InfoAutorBitacora } from './domain/bitacora';

export interface UsuarioRepository {
  crear(usuario: Usuario, idRol: number, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerUsuarios(): Promise<Usuario[]>;
  obtenerUsuarioPorId(id: number): Promise<Usuario | null>;
  usuarioEstaActivo(id: number): Promise<boolean>;
  obtenerUsuarioPorNombre(nombre_usuario: string): Promise<Usuario | null>;
  obtenerUsuarioPorEmail(email: string): Promise<Usuario | null>;
  obtenerUsuarioPorEmpleado(idEmpleado: number): Promise<Usuario | null>;
  desactivarUsuario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarUsuario(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  actualizarNombreUsuario(nombre: string, id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  actualizarEmailUsuario(email: string, id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  asignarRolUsuario(id: number, idRol: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  resetPassword(id: number, passwordHash: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  actualizarPassword(id: number, passwordHash: string, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerPasswordHashPorId(id: number): Promise<string | null>;
  obtenerPermisosEspecialesDeUsuario(id: number): Promise<PermisoUsuario[]>;
  asignarPermisoEspecial(
    id: number,
    idPermiso: number,
    permitido: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void>;
  desactivarPermisoEspecial(id: number, idPermiso: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
