import { Planilla } from './domain/planilla';
import { DetallePlanilla } from './domain/detallePlanilla';

export interface PlanillaRepository {
  crear(planilla: Planilla): Promise<number>;
  crearDetalle(detalle: DetallePlanilla): Promise<number>;
  obtenerPlanillas(): Promise<Planilla[]>;
  obtenerPlanillaPorId(id: number): Promise<Planilla | null>;
  obtenerDetallePorPlanilla(idPlanilla: number): Promise<DetallePlanilla[]>;
  activarPlanilla(id: number): Promise<void>;
  desactivarPlanilla(id: number): Promise<void>;
  obtenerPlanillasParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<(Planilla & { detalle: DetallePlanilla[] })[]>;
}
