import { EntregaDocumento } from './domain/entregaDocumento';

export interface EntregaDocumentoFiltros {
  id_alumno?: string;
  id_ciclo?: number;
}

export interface EntregaDocumentoRepository {
  crearEntrega(entrega: EntregaDocumento): Promise<number>;
  obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]>;
  obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null>;
  obtenerEntregaPorAlumnoDocumentoCiclo(
    id_alumno: string,
    id_documento: number,
    id_ciclo: number,
  ): Promise<EntregaDocumento | null>;
  editarEntrega(id: number, entrega: EntregaDocumento): Promise<void>;
}
