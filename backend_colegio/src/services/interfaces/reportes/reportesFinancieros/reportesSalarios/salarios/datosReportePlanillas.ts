import { PlanillaConDetalle } from '../../../../planilla.service.interface';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';

export interface DatosReportePlanillas {
  planillas: PlanillaConDetalle[];
  cantidadPlanillas: number;
  totalGeneral: number;
  ciclo: CicloEscolar;
}
