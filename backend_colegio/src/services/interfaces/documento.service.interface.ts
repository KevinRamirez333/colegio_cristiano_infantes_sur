import { Documento } from '../repositories/domain/documento';

export interface DocumentoServiceInterface {
  crearDocumento(documento: Documento): Promise<number>;
  obtenerDocumentos(): Promise<Documento[]>;
  obtenerDocumentoPorId(id: number): Promise<Documento | null>;
  actualizarDocumento(id: number, documento: Documento): Promise<void>;
  activarDocumento(id: number): Promise<void>;
  desactivarDocumento(id: number): Promise<void>;
}
