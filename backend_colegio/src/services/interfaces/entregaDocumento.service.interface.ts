import { EntregaDocumento } from '../repositories/domain/entregaDocumento';
import { EntregaDocumentoFiltros } from '../repositories/entregaDocumento.repository';

export interface EntregaDocumentoServiceInterface {
  crearEntrega(entrega: EntregaDocumento): Promise<number>;
  obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]>;
  obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null>;
  editarEntrega(id: number, entrega: EntregaDocumento): Promise<void>;
  anularEntrega(id: number): Promise<void>;
  activarEntrega(id: number): Promise<void>;
}
