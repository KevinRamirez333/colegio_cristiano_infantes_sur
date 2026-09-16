import { Adelanto } from '../../../../../repositories/domain/adelanto';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';

export interface DatosReporteAdelantos {
  adelantos: Adelanto[];
  cantidadAdelantos: number;
  totalGeneral: number;
  ciclo: CicloEscolar;
}
