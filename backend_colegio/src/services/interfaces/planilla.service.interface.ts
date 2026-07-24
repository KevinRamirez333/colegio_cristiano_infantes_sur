import { Planilla } from '../repositories/domain/planilla';
import { DetallePlanilla } from '../repositories/domain/detallePlanilla';

export interface PlanillaConDetalle extends Planilla {
  detalle: DetallePlanilla[];
}

export interface PlanillaServiceInterface {
  crearPlanilla(planilla: Planilla): Promise<number>;
  obtenerPlanillas(): Promise<Planilla[]>;
  obtenerPlanillaConDetalle(id: number): Promise<PlanillaConDetalle | null>;
  activarPlanilla(id: number): Promise<void>;
  desactivarPlanilla(id: number): Promise<void>;
}
