import { PagoUniformeConDetalle } from '../../../../../repositories/domain/pagoUniforme';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';
import { ResumenUniformeReporte } from './resumenUniformeReporte';

export interface DatosReportePagosUniformes {
  pagos: PagoUniformeConDetalle[];
  resumenPorUniforme: ResumenUniformeReporte[];
  totalGeneral: number;
  ciclo: CicloEscolar;
}
