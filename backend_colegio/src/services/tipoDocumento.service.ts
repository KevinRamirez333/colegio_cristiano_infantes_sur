import { TipoDocumentoServiceInterface } from './interfaces/tipoDocumento.service.interface';
import { TipoDocumentoRepository } from './repositories/tipoDocumento.repository';
import { TipoDocumento } from './repositories/domain/tipoDocumento';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class TipoDocumentoService implements TipoDocumentoServiceInterface {
  constructor(private tipoDocumentoRepository: TipoDocumentoRepository) {}

  async crearTipoDocumento(tipoDocumento: TipoDocumento, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!tipoDocumento.nombre) {
      throw new Error('El nombre del tipo de documento es requerido');
    }
    const nombre = tipoDocumento.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del tipo de documento es requerido');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorNombre(nombre);
    if (tipoDocumentoExistente) {
      throw new ErrorConflicto('Ya existe un tipo de documento con ese nombre');
    }
    return await this.tipoDocumentoRepository.crearTipoDocumento({ ...tipoDocumento, nombre }, infoAutor);
  }
  async obtenerTiposDocumento(): Promise<TipoDocumento[]> {
    return await this.tipoDocumentoRepository.obtenerTiposDocumento();
  }
  async obtenerTipoDocumentoPorId(id: number): Promise<TipoDocumento | null> {
    if (!id) {
      throw new Error('El id del tipo de documento es requerido');
    }
    return await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
  }
  async actualizarTipoDocumento(
    id: number,
    tipoDocumento: TipoDocumento,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    if (!id || !tipoDocumento.nombre) {
      throw new Error('Faltan datos para actualizar el tipo de documento');
    }
    const nombre = tipoDocumento.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el tipo de documento');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
    if (!tipoDocumentoExistente) {
      throw new ErrorNoEncontrado('Tipo de documento no encontrado');
    }
    const tipoDocumentoConMismoNombre = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorNombre(nombre);
    if (tipoDocumentoConMismoNombre && tipoDocumentoConMismoNombre.id_tipo_documento !== id) {
      throw new ErrorConflicto('Ya existe un tipo de documento con ese nombre');
    }
    await this.tipoDocumentoRepository.actualizarTipoDocumento(id, { ...tipoDocumento, nombre }, infoAutor);
  }
  async activarTipoDocumento(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de documento es requerido');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
    if (!tipoDocumentoExistente) {
      throw new ErrorNoEncontrado('Tipo de documento no encontrado');
    }
    await this.tipoDocumentoRepository.activarTipoDocumento(id, infoAutor);
  }
  async desactivarTipoDocumento(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de documento es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el tipo de documento');
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
    if (!tipoDocumentoExistente) {
      throw new ErrorNoEncontrado('Tipo de documento no encontrado');
    }
    await this.tipoDocumentoRepository.desactivarTipoDocumento(id, infoAutor, motivoLimpio);
  }
}
