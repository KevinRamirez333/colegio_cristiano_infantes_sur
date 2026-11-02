import { RolServiceInterface } from './interfaces/rol.service.interface';
import { Rol } from './repositories/domain/rol';
import { Permiso } from './repositories/domain/permiso';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { RolRepository, RolSelector } from './repositories/rol.repository';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import { cacheSesion } from '../common/cache/cacheSesion';

export class RolService implements RolServiceInterface {
  constructor(private rolRepository: RolRepository) {}

  async obtenerTodosRoles(): Promise<Rol[]> {
    const roles = await this.rolRepository.obtenerTodosRoles();
    if (roles.length === 0) {
      throw new Error('No se encontraron roles');
    }
    return roles;
  }
  async obtenerRolesSelector(): Promise<RolSelector[]> {
    return await this.rolRepository.obtenerRolesSelector();
  }
  async obtenerRolPorId(id: number): Promise<Rol | null> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const rol = await this.rolRepository.obtenerRolPorId(id);
    if (!rol) {
      throw new ErrorNoEncontrado('Rol no encontrado');
    }
    return rol;
  }
  async crearRol(rol: Rol, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!rol.nombre || !rol.descripcion) {
      throw new Error('Faltan datos para crear el rol');
    }
    return await this.rolRepository.crearRol(rol, infoAutor);
  }
  async actualizarRol(id: number, rol: Rol, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !rol.nombre || !rol.descripcion) {
      throw new Error('Faltan datos para actualizar el rol');
    }
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new ErrorNoEncontrado('Rol no encontrado');
    }
    await this.rolRepository.actualizarRol(id, rol, infoAutor);
    cacheSesion.invalidarTodo();
  }
  async desactivarRol(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el rol');
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new ErrorNoEncontrado('No existe ningun rol asociado a ese id');
    }
    await this.rolRepository.desactivarRol(id, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
  async activarRol(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new ErrorNoEncontrado('No existe ningun rol asociado a ese id');
    }
    await this.rolRepository.activarRol(id, infoAutor);
    cacheSesion.invalidarTodo();
  }
  async obtenerPermisosDeRol(id: number): Promise<Permiso[]> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new ErrorNoEncontrado('Rol no encontrado');
    }
    return await this.rolRepository.obtenerPermisosDeRol(id);
  }
  async asignarPermisos(id: number, idsPermiso: number[], infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    if (!Array.isArray(idsPermiso)) {
      throw new Error('La lista de permisos debe ser un arreglo');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para modificar los permisos del rol');
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new ErrorNoEncontrado('Rol no encontrado');
    }
    await this.rolRepository.asignarPermisos(id, idsPermiso, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
}
