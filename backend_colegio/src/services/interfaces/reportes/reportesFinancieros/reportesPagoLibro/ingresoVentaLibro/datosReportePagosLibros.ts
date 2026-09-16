import { PagoLibroConDetalle } from '../../../../../repositories/domain/pagoLibro';
import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';
import { ResumenLibroVendido } from './resumenLibroVendido';
import { ResumenPaqueteVendido } from './resumenPaqueteVendido';

export interface DatosReportePagosLibros {
  pagos: PagoLibroConDetalle[];
  resumenLibros: ResumenLibroVendido[];
  resumenPaquetes: ResumenPaqueteVendido[];
  totalLibrosVendidos: number;
  totalPaquetesVendidos: number;
  totalGeneral: number;
  ciclo: CicloEscolar;
}
