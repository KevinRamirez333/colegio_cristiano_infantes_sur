import { TipoDocumento } from '../repositories/domain/tipoDocumento';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface TipoDocumentoServiceInterface {
  crearTipoDocumento(tipoDocumento: TipoDocumento, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTiposDocumento(): Promise<TipoDocumento[]>;
  obtenerTipoDocumentoPorId(id: number): Promise<TipoDocumento | null>;
  actualizarTipoDocumento(id: number, tipoDocumento: TipoDocumento, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTipoDocumento(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTipoDocumento(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
