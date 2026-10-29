import { TipoDocumento } from './domain/tipoDocumento';
import { InfoAutorBitacora } from './domain/bitacora';

export interface TipoDocumentoRepository {
  crearTipoDocumento(tipoDocumento: TipoDocumento, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerTiposDocumento(): Promise<TipoDocumento[]>;
  obtenerTipoDocumentoPorId(id: number): Promise<TipoDocumento | null>;
  obtenerTipoDocumentoPorNombre(nombre: string): Promise<TipoDocumento | null>;
  actualizarTipoDocumento(id: number, tipoDocumento: TipoDocumento, infoAutor: InfoAutorBitacora): Promise<void>;
  activarTipoDocumento(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarTipoDocumento(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
