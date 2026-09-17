import { Planilla } from '../repositories/domain/planilla';
import { DetallePlanilla } from '../repositories/domain/detallePlanilla';
import { DatosReportePlanillas } from './reportes/reportesFinancieros/reportesSalarios/salarios/datosReportePlanillas';

export interface PlanillaConDetalle extends Planilla {
  detalle: DetallePlanilla[];
}

export interface PlanillaServiceInterface {
  crearPlanilla(planilla: Planilla): Promise<number>;
  obtenerPlanillas(): Promise<Planilla[]>;
  obtenerPlanillaConDetalle(id: number): Promise<PlanillaConDetalle | null>;
  activarPlanilla(id: number): Promise<void>;
  desactivarPlanilla(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePlanillas>;
}
