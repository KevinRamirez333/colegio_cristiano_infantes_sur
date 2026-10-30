import { EntregaDocumento } from '../repositories/domain/entregaDocumento';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { EntregaDocumentoFiltros } from '../repositories/entregaDocumento.repository';
import { DatosReporteEntregaAlumnos } from './reportes/reportesAcademicos/reportesEntregaDocumentos/entregaAlumnos/datosReporteEntregaAlumnos';

export interface EntregaDocumentoServiceInterface {
  crearEntrega(entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]>;
  obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null>;
  editarEntrega(id: number, entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<void>;
  anularEntrega(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<DatosReporteEntregaAlumnos>;
}
