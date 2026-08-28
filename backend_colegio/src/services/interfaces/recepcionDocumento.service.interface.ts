import { RecepcionDocumento } from '../repositories/domain/recepcionDocumento';
import { RecepcionDocumentoFiltros } from '../repositories/recepcionDocumento.repository';

export interface RecepcionDocumentoServiceInterface {
  crearRecepcion(recepcion: RecepcionDocumento): Promise<number>;
  obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null>;
  editarRecepcion(id: number, recepcion: RecepcionDocumento): Promise<void>;
  anularRecepcion(id: number): Promise<void>;
  activarRecepcion(id: number): Promise<void>;
}
