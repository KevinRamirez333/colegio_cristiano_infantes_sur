import { RecepcionDocumento } from './domain/recepcionDocumento';

export interface RecepcionDocumentoFiltros {
  id_alumno?: string;
  id_ciclo?: number;
}

// Fila para el reporte "Documentación entregada": a diferencia de obtenerRecepciones
// (que no trae el nombre del tipo de documento, se resuelve en el frontend contra el
// catálogo cargado), esta sí hace el JOIN con tipo_documento porque el PDF se arma en
// el servidor y no tiene ese catálogo a la mano.
export interface FilaRecepcionParaReporte {
  alumno: string;
  documento: string;
  fecha_recepcion: string | Date | null;
  estado: 'pendiente' | 'recibido' | 'incompleto';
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
  obtenerRecepcionesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaRecepcionParaReporte[]>;
}
