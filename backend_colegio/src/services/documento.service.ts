import { DocumentoServiceInterface } from './interfaces/documento.service.interface';
import { DocumentoRepository } from './repositories/documento.repository';
import { Documento } from './repositories/domain/documento';

export class DocumentoService implements DocumentoServiceInterface {
  constructor(private documentoRepository: DocumentoRepository) {}

  async crearDocumento(documento: Documento): Promise<number> {
    if (!documento.nombre) {
      throw new Error('El nombre del documento es requerido');
    }
    const nombre = documento.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del documento es requerido');
    }
    const documentoExistente = await this.documentoRepository.obtenerDocumentoPorNombre(nombre);
    if (documentoExistente) {
      throw new Error('Ya existe un documento con ese nombre');
    }
    return await this.documentoRepository.crearDocumento({ ...documento, nombre });
  }
  async obtenerDocumentos(): Promise<Documento[]> {
    return await this.documentoRepository.obtenerDocumentos();
  }
  async obtenerDocumentoPorId(id: number): Promise<Documento | null> {
    if (!id) {
      throw new Error('El id del documento es requerido');
    }
    return await this.documentoRepository.obtenerDocumentoPorId(id);
  }
  async actualizarDocumento(id: number, documento: Documento): Promise<void> {
    if (!id || !documento.nombre) {
      throw new Error('Faltan datos para actualizar el documento');
    }
    const nombre = documento.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el documento');
    }
    const documentoExistente = await this.documentoRepository.obtenerDocumentoPorId(id);
    if (!documentoExistente) {
      throw new Error('Documento no encontrado');
    }
    const documentoConMismoNombre = await this.documentoRepository.obtenerDocumentoPorNombre(nombre);
    if (documentoConMismoNombre && documentoConMismoNombre.id_documento !== id) {
      throw new Error('Ya existe un documento con ese nombre');
    }
    await this.documentoRepository.actualizarDocumento(id, { ...documento, nombre });
  }
  async activarDocumento(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del documento es requerido');
    }
    const documentoExistente = await this.documentoRepository.obtenerDocumentoPorId(id);
    if (!documentoExistente) {
      throw new Error('Documento no encontrado');
    }
    await this.documentoRepository.activarDocumento(id);
  }
  async desactivarDocumento(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del documento es requerido');
    }
    const documentoExistente = await this.documentoRepository.obtenerDocumentoPorId(id);
    if (!documentoExistente) {
      throw new Error('Documento no encontrado');
    }
    await this.documentoRepository.desactivarDocumento(id);
  }
}
