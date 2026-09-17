import { EntregaDocumento } from '../repositories/domain/entregaDocumento';
import { EntregaDocumentoFiltros } from '../repositories/entregaDocumento.repository';
import { DatosReporteEntregaAlumnos } from './reportes/reportesAcademicos/reportesEntregaDocumentos/entregaAlumnos/datosReporteEntregaAlumnos';

export interface EntregaDocumentoServiceInterface {
  crearEntrega(entrega: EntregaDocumento): Promise<number>;
  obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]>;
  obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null>;
  editarEntrega(id: number, entrega: EntregaDocumento): Promise<void>;
  anularEntrega(id: number): Promise<void>;
  activarEntrega(id: number): Promise<void>;
  generarDatosReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<DatosReporteEntregaAlumnos>;
}
