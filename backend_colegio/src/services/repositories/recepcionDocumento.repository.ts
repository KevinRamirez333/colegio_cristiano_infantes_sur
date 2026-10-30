import { RecepcionDocumento } from './domain/recepcionDocumento';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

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
  crearRecepcion(recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null>;
  obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<RecepcionDocumento | null>;
  editarRecepcion(id: number, recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<void>;
  // Una recepción anulada no se reactiva.
  anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idRecepcion: number): Promise<HistorialAnulacion[]>;
  obtenerRecepcionesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaRecepcionParaReporte[]>;
}
