import { PagoInscripcionConDetalle } from '../../../../../repositories/domain/pagoInscripcion';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';

export interface DatosReportePagosInscripcion {
  pagos: PagoInscripcionConDetalle[];
  totalGeneral: number;
  ciclo: CicloEscolar;
}
