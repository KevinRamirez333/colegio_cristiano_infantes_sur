import { EntregaDocumento } from './domain/entregaDocumento';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

export interface EntregaDocumentoFiltros {
  id_alumno?: string;
  id_ciclo?: number;
}

// Fila para el reporte "Entrega de Documentación": a diferencia de obtenerEntregas (que
// no trae los nombres de tipo de documento/empleado/encargado, se resuelven en el
// frontend contra catálogos ya cargados), esta sí hace todos los JOIN porque el PDF se
// arma en el servidor y no tiene esos catálogos a la mano.
export interface FilaEntregaParaReporte {
  entregado_por: string;
  alumno: string;
  encargado: string;
  documento: string;
  fecha_entrega: string | Date | null;
  estado: 'pendiente' | 'entregado' | 'incompleto';
}

export interface EntregaDocumentoRepository {
  crearEntrega(entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]>;
  obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null>;
  obtenerEntregaPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<EntregaDocumento | null>;
  editarEntrega(id: number, entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<void>;
  // Una entrega anulada no se reactiva.
  anularEntrega(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idEntrega: number): Promise<HistorialAnulacion[]>;
  obtenerEntregasParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<FilaEntregaParaReporte[]>;
}
