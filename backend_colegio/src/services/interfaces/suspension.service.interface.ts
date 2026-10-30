import { Suspension } from '../repositories/domain/suspension';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteSuspensiones } from './reportes/reportesAcademicos/reportesSuspensiones/suspensionesPeriodo/datosReporteSuspensiones';

export interface SuspensionServiceInterface {
  crearSuspension(suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerSuspensiones(): Promise<Suspension[]>;
  obtenerSuspensionPorId(id: number): Promise<Suspension | null>;
  editarSuspension(id: number, suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<void>;
  activarSuspension(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  anularSuspension(id: number, infoAutor: InfoAutorBitacora, motivoAnulacion: string): Promise<void>;
  generarDatosReporte(fechaInicio: string, fechaFin: string): Promise<DatosReporteSuspensiones>;
}
