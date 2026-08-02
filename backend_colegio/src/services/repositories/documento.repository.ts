import { Documento } from './domain/documento';

export interface DocumentoRepository {
  crearDocumento(documento: Documento): Promise<number>;
  obtenerDocumentos(): Promise<Documento[]>;
  obtenerDocumentoPorId(id: number): Promise<Documento | null>;
  obtenerDocumentoPorNombre(nombre: string): Promise<Documento | null>;
  actualizarDocumento(id: number, documento: Documento): Promise<void>;
  activarDocumento(id: number): Promise<void>;
  desactivarDocumento(id: number): Promise<void>;
}
