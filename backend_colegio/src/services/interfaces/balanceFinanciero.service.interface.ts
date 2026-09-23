import { DatosReporteBalance } from './reportes/reportesFinancieros/balanceFinanciero/datosReporteBalance';

export interface BalanceFinancieroServiceInterface {
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteBalance>;
}
