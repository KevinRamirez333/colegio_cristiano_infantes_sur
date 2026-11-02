import { PermisoServiceInterface } from './interfaces/permiso.service.interface';
import { Permiso } from './repositories/domain/permiso';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { DatosEditablesPermiso, PermisoRepository, PermisoSelector } from './repositories/permiso.repository';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import { cacheSesion } from '../common/cache/cacheSesion';

export class PermisoService implements PermisoServiceInterface {
  constructor(private permisoRepository: PermisoRepository) {}

  async obtenerTodosPermisos(): Promise<Permiso[]> {
    return await this.permisoRepository.obtenerTodosPermisos();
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
      throw new ErrorNoEncontrado('Permiso no encontrado');
    }
    return permiso;
  }
  async actualizarPermiso(id: number, datos: DatosEditablesPermiso, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !datos.nombre) {
      throw new Error('Faltan datos para actualizar el permiso');
    }
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permisoExistente) {
      throw new ErrorNoEncontrado('Permiso no encontrado');
    }
    await this.permisoRepository.actualizarPermiso(id, datos, infoAutor);
    cacheSesion.invalidarTodo();
  }
  async desactivarPermiso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del permiso es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el permiso');
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permisoExistente) {
      throw new ErrorNoEncontrado('No existe ningún permiso asociado a ese id');
    }
    await this.permisoRepository.desactivarPermiso(id, infoAutor, motivoLimpio);
    cacheSesion.invalidarTodo();
  }
  async activarPermiso(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del permiso es requerido');
    }
    const permisoExistente = await this.permisoRepository.obtenerPermisoPorId(id);
    if (!permisoExistente) {
      throw new ErrorNoEncontrado('No existe ningún permiso asociado a ese id');
    }
    await this.permisoRepository.activarPermiso(id, infoAutor);
    cacheSesion.invalidarTodo();
  }
}
