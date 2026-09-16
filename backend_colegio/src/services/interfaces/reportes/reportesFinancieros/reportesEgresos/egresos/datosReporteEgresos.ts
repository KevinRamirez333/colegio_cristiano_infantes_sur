import { Egreso } from '../../../../../repositories/domain/egreso';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';
import { ResumenTipoEgresoReporte } from './resumenTipoEgresoReporte';

export interface DatosReporteEgresos {
  egresos: Egreso[];
  resumenPorTipo: ResumenTipoEgresoReporte[];
  cantidadEgresos: number;
  totalGeneral: number;
  ciclo: CicloEscolar;
}
