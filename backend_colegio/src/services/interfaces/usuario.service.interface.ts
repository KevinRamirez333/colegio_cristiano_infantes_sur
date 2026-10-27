import { Usuario } from '../repositories/domain/usuario';
import { PermisoUsuario } from '../repositories/domain/permisoUsuario';
import { Permiso } from '../repositories/domain/permiso';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface UsuarioServiceInterface {
  crearUsuario(
    nombre_usuario: string,
    password: string,
    id_empleado: number,
    email: string,
    id_rol: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<number>;
  obtenerUsuarios(): Promise<Usuario[]>;
  obtenerUsuarioPorId(id: number): Promise<Usuario | null>;
  usuarioEstaActivo(id: number): Promise<boolean>;
  obtenerUsuarioPorNombre(nombre_usuario: string): Promise<Usuario | null>;
  desactivarUsuario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarUsuario(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  actualizarNombreUsuario(nombre: string, id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  actualizarEmailUsuario(email: string, id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  asignarRolUsuario(id: number, idRol: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  resetPassword(
    id: number,
    nuevaPassword: string,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<{ message: string }>;
  cambiarPassword(
    id: number,
    passwordActual: string,
    nuevaPassword: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<{ message: string }>;
  obtenerPermisosEspecialesDeUsuario(id: number): Promise<PermisoUsuario[]>;
  asignarPermisoEspecial(
    id: number,
    idPermiso: number,
    permitido: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void>;
  desactivarPermisoEspecial(id: number, idPermiso: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerPermisosEfectivos(id: number): Promise<Permiso[]>;
}
