import { PermisoServiceInterface } from './interfaces/permiso.service.interface';
import { Permiso } from './repositories/domain/permiso';
import { PermisoRepository, PermisoSelector } from './repositories/permiso.repository';

export class PermisoService implements PermisoServiceInterface {
  constructor(private permisoRepository: PermisoRepository) {}

  async obtenerTodosPermisos(): Promise<Permiso[]> {
    const permisos = await this.permisoRepository.obtenerTodosPermisos();
    if (permisos.length === 0) {
      throw new Error('No se encontraron permisos');
    }
    return permisos;
  }
  async obtenerPermisosSelector(): Promise<PermisoSelector[]> {
    return await this.permisoRepository.obtenerPermisosSelector();
  }
  async obtenerPermisoPorId(id: number): Promise<Permiso | null> {
    if (!id) {
      throw new Error('El id del permiso es requerido');
    }
    const permiso = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permiso) {
      throw new Error('Permiso no encontrado');
    }
    return permiso;
  }
  async crearPermiso(permiso: Permiso): Promise<number> {
    if (!permiso.codigo || !permiso.nombre || !permiso.modulo || !permiso.accion) {
      throw new Error('Faltan datos para crear el permiso');
    }
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorCodigo(permiso.codigo);
    if (permisoExistente) {
      throw new Error('Ya existe un permiso con ese código');
    }
    return await this.permisoRepository.crearPermiso(permiso);
  }
  async actualizarPermiso(id: number, permiso: Permiso): Promise<void> {
    if (!id || !permiso.nombre || !permiso.modulo || !permiso.accion) {
      throw new Error('Faltan datos para actualizar el permiso');
    }
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permisoExistente) {
      throw new Error('Permiso no encontrado');
    }
    await this.permisoRepository.actualizarPermiso(id, permiso);
  }
  async desactivarPermiso(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del permiso es requerido');
    }
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permisoExistente) {
      throw new Error('No existe ningún permiso asociado a ese id');
    }
    await this.permisoRepository.desactivarPermiso(id);
  }
  async activarPermiso(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del permiso es requerido');
    }
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permisoExistente) {
      throw new Error('No existe ningún permiso asociado a ese id');
    }
    await this.permisoRepository.activarPermiso(id);
  }
}
