import { Egreso } from '../repositories/domain/egreso';
import { DatosReporteEgresos } from './reportes/reportesFinancieros/reportesEgresos/egresos/datosReporteEgresos';

export interface EgresoServiceInterface {
  crearEgreso(egreso: Egreso): Promise<number>;
  obtenerEgresos(): Promise<Egreso[]>;
  obtenerEgresoPorId(id: number): Promise<Egreso | null>;
  anularEgreso(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteEgresos>;
}
