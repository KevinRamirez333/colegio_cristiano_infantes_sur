import { RolServiceInterface } from './interfaces/rol.service.interface';
import { Rol } from './repositories/domain/rol';
import { Permiso } from './repositories/domain/permiso';
import { RolRepository, RolSelector } from './repositories/rol.repository';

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
      throw new Error('Rol no encontrado');
    }
    return rol;
  }
  async crearRol(rol: Rol): Promise<number> {
    if (!rol.nombre || !rol.descripcion) {
      throw new Error('Faltan datos para crear el rol');
    }
    return await this.rolRepository.crearRol(rol);
  }
  async actualizarRol(id: number,rol: Rol): Promise<void> {
    console.log(rol);
    if (!id|| !rol.nombre || !rol.descripcion) {
      throw new Error('Faltan datos para actualizar el rol');
    }
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new Error('Rol no encontrado');
    }
    await this.rolRepository.actualizarRol(id,rol);
  }
  async desactivarRol(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const usuarioExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!usuarioExistente) {
      throw new Error('No existe ningun rol asociado a ese id');
    }
    await this.rolRepository.desactivarRol(id);
  }
  async activarRol(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const usuarioExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!usuarioExistente) {
      throw new Error('No existe ningun rol asociado a ese id');
    }
    await this.rolRepository.activarRol(id);
  }
  async obtenerPermisosDeRol(id: number): Promise<Permiso[]> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new Error('Rol no encontrado');
    }
    return await this.rolRepository.obtenerPermisosDeRol(id);
  }
  async asignarPermisos(id: number, idsPermiso: number[]): Promise<void> {
    if (!id) {
      throw new Error('El id del rol es requerido');
    }
    if (!Array.isArray(idsPermiso)) {
      throw new Error('La lista de permisos debe ser un arreglo');
    }
    const rolExistente = await this.rolRepository.obtenerRolPorId(id);
    if (!rolExistente) {
      throw new Error('Rol no encontrado');
    }
    await this.rolRepository.asignarPermisos(id, idsPermiso);
  }
}
