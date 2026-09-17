import { RecepcionDocumento } from '../repositories/domain/recepcionDocumento';
import { RecepcionDocumentoFiltros } from '../repositories/recepcionDocumento.repository';
import { DatosReporteDocumentacionAlumnos } from './reportes/reportesAcademicos/reportesRecepcionDocumentos/documentacionAlumnos/datosReporteDocumentacionAlumnos';

export interface RecepcionDocumentoServiceInterface {
  crearRecepcion(recepcion: RecepcionDocumento): Promise<number>;
  obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null>;
  editarRecepcion(id: number, recepcion: RecepcionDocumento): Promise<void>;
  anularRecepcion(id: number): Promise<void>;
  activarRecepcion(id: number): Promise<void>;
  generarDatosReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<DatosReporteDocumentacionAlumnos>;
}
