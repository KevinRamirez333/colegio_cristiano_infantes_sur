import { CicloEscolar } from '../../../../repositories/domain/cicloEscolar';
import { ConceptoMontoBalance } from '../../../../repositories/balanceFinanciero.repository';

export interface GrupoBalance {
  desglose: ConceptoMontoBalance[];
  total: number;
}

export interface DatosReporteBalance {
  ingresos: GrupoBalance;
  egresos: GrupoBalance;
  balanceNeto: number;
  ciclo: CicloEscolar;
}
