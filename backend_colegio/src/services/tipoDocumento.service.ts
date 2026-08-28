import { TipoDocumentoServiceInterface } from './interfaces/tipoDocumento.service.interface';
import { TipoDocumentoRepository } from './repositories/tipoDocumento.repository';
import { TipoDocumento } from './repositories/domain/tipoDocumento';

export class TipoDocumentoService implements TipoDocumentoServiceInterface {
  constructor(private tipoDocumentoRepository: TipoDocumentoRepository) {}

  async crearTipoDocumento(tipoDocumento: TipoDocumento): Promise<number> {
    if (!tipoDocumento.nombre) {
      throw new Error('El nombre del tipo de documento es requerido');
    }
    const nombre = tipoDocumento.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del tipo de documento es requerido');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorNombre(nombre);
    if (tipoDocumentoExistente) {
      throw new Error('Ya existe un tipo de documento con ese nombre');
    }
    return await this.tipoDocumentoRepository.crearTipoDocumento({ ...tipoDocumento, nombre });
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
  async actualizarTipoDocumento(id: number, tipoDocumento: TipoDocumento): Promise<void> {
    if (!id || !tipoDocumento.nombre) {
      throw new Error('Faltan datos para actualizar el tipo de documento');
    }
    const nombre = tipoDocumento.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el tipo de documento');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
    if (!tipoDocumentoExistente) {
      throw new Error('Tipo de documento no encontrado');
    }
    const tipoDocumentoConMismoNombre = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorNombre(nombre);
    if (tipoDocumentoConMismoNombre && tipoDocumentoConMismoNombre.id_tipo_documento !== id) {
      throw new Error('Ya existe un tipo de documento con ese nombre');
    }
    await this.tipoDocumentoRepository.actualizarTipoDocumento(id, { ...tipoDocumento, nombre });
  }
  async activarTipoDocumento(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de documento es requerido');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
    if (!tipoDocumentoExistente) {
      throw new Error('Tipo de documento no encontrado');
    }
    await this.tipoDocumentoRepository.activarTipoDocumento(id);
  }
  async desactivarTipoDocumento(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del tipo de documento es requerido');
    }
    const tipoDocumentoExistente = await this.tipoDocumentoRepository.obtenerTipoDocumentoPorId(id);
    if (!tipoDocumentoExistente) {
      throw new Error('Tipo de documento no encontrado');
    }
    await this.tipoDocumentoRepository.desactivarTipoDocumento(id);
  }
}
