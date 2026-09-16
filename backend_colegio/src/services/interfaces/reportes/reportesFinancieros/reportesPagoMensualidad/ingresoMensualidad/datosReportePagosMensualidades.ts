import { PagoMensualidadConDetalle } from '../../../../../repositories/domain/pagoMensualidad';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';
import { ResumenGradoMensualidadReporte } from './resumenGradoMensualidadReporte';

export interface DatosReportePagosMensualidades {
  pagos: PagoMensualidadConDetalle[];
  resumenPorGrado: ResumenGradoMensualidadReporte[];
  totalMensualidadesPagadas: number;
  totalGeneral: number;
  ciclo: CicloEscolar;
}
