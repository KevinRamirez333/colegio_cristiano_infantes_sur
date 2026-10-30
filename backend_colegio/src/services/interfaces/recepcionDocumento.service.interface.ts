import { RecepcionDocumento } from '../repositories/domain/recepcionDocumento';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { RecepcionDocumentoFiltros } from '../repositories/recepcionDocumento.repository';
import { DatosReporteDocumentacionAlumnos } from './reportes/reportesAcademicos/reportesRecepcionDocumentos/documentacionAlumnos/datosReporteDocumentacionAlumnos';

export interface RecepcionDocumentoServiceInterface {
  crearRecepcion(recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null>;
  editarRecepcion(id: number, recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<void>;
  anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarRecepcion(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  generarDatosReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<DatosReporteDocumentacionAlumnos>;
}
