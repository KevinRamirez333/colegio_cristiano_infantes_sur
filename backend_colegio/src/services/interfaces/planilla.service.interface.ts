import { Planilla } from '../repositories/domain/planilla';
import { DetallePlanilla } from '../repositories/domain/detallePlanilla';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { DatosReportePlanillas } from './reportes/reportesFinancieros/reportesSalarios/salarios/datosReportePlanillas';

export interface PlanillaConDetalle extends Planilla {
  detalle: DetallePlanilla[];
}

export interface PlanillaServiceInterface {
  crearPlanilla(planilla: Planilla, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerPlanillas(): Promise<Planilla[]>;
  obtenerPlanillaConDetalle(id: number): Promise<PlanillaConDetalle | null>;
  anularPlanilla(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(meses: number[], idCiclo: number): Promise<DatosReportePlanillas>;
}
