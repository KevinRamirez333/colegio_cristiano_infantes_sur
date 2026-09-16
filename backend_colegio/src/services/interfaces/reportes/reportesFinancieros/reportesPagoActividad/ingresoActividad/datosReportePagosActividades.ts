import { PagoActividadConDetalle } from '../../../../../repositories/domain/pagoActividad';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';
import { ResumenActividadReporte } from './resumenActividadReporte';

export interface DatosReportePagosActividades {
  pagos: PagoActividadConDetalle[];
  resumenPorActividad: ResumenActividadReporte[];
  totalGeneral: number;
  ciclo: CicloEscolar;
}
