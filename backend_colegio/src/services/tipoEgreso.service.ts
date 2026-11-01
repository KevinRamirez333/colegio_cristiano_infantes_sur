import { TipoEgresoServiceInterface } from './interfaces/tipoEgreso.service.interface';
import { TipoEgresoRepository } from './repositories/tipoEgreso.repository';
import { TipoEgreso } from './repositories/domain/tipoEgreso';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class TipoEgresoService implements TipoEgresoServiceInterface {
  constructor(private tipoEgresoRepository: TipoEgresoRepository) {}

  async crearTipoEgreso(tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!tipo.nombre) {
      throw new Error('El nombre del tipo de egreso es requerido');
    }
    const nombre = tipo.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del tipo de egreso es requerido');
    }
    const tipoExistente = await this.tipoEgresoRepository.obtenerTipoEgresoPorNombre(nombre);
    if (tipoExistente) {
      throw new ErrorConflicto('Ya existe un tipo de egreso con ese nombre');
    }
    return await this.tipoEgresoRepository.crearTipoEgreso({ ...tipo, nombre }, infoAutor);
  }
  async obtenerTiposEgreso(): Promise<TipoEgreso[]> {
    return await this.tipoEgresoRepository.obtenerTiposEgreso();
  }
  async obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null> {
    if (!id) {
      throw new Error('El id del tipo de egreso es requerido');
    }
    return await this.tipoEgresoRepository.obtenerTipoEgresoPorId(id);
  }
  async actualizarTipoEgreso(id: number, tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !tipo.nombre) {
      throw new Error('Faltan datos para actualizar el tipo de egreso');
    }
    const nombre = tipo.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el tipo de egreso');
    }
    const tipoExistente = await this.tipoEgresoRepository.obtenerTipoEgresoPorId(id);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de egreso no encontrado');
    }
    const tipoConMismoNombre = await this.tipoEgresoRepository.obtenerTipoEgresoPorNombre(nombre);
    if (tipoConMismoNombre && tipoConMismoNombre.id_tipo_egreso !== id) {
      throw new ErrorConflicto('Ya existe un tipo de egreso con ese nombre');
    }
    await this.tipoEgresoRepository.actualizarTipoEgreso(id, { ...tipo, nombre }, infoAutor);
  }
  async activarTipoEgreso(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de egreso es requerido');
    }
    const tipoExistente = await this.tipoEgresoRepository.obtenerTipoEgresoPorId(id);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de egreso no encontrado');
    }
    await this.tipoEgresoRepository.activarTipoEgreso(id, infoAutor);
  }
  async desactivarTipoEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de egreso es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el tipo de egreso');
    const tipoExistente = await this.tipoEgresoRepository.obtenerTipoEgresoPorId(id);
    if (!tipoExistente) {
      throw new ErrorNoEncontrado('Tipo de egreso no encontrado');
    }
    await this.tipoEgresoRepository.desactivarTipoEgreso(id, infoAutor, motivoLimpio);
  }
}
