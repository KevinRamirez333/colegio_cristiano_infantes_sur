import { TipoDocumento } from '../repositories/domain/tipoDocumento';

export interface TipoDocumentoServiceInterface {
  crearTipoDocumento(tipoDocumento: TipoDocumento): Promise<number>;
  obtenerTiposDocumento(): Promise<TipoDocumento[]>;
  obtenerTipoDocumentoPorId(id: number): Promise<TipoDocumento | null>;
  actualizarTipoDocumento(id: number, tipoDocumento: TipoDocumento): Promise<void>;
  activarTipoDocumento(id: number): Promise<void>;
  desactivarTipoDocumento(id: number): Promise<void>;
}
