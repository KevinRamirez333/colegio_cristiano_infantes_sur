import { RecepcionDocumento } from './domain/recepcionDocumento';

export interface RecepcionDocumentoFiltros {
  id_alumno?: string;
  id_ciclo?: number;
}

export interface RecepcionDocumentoRepository {
  crearRecepcion(recepcion: RecepcionDocumento): Promise<number>;
  obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null>;
  obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<RecepcionDocumento | null>;
  editarRecepcion(id: number, recepcion: RecepcionDocumento): Promise<void>;
  anularRecepcion(id: number): Promise<void>;
  activarRecepcion(id: number): Promise<void>;
}
