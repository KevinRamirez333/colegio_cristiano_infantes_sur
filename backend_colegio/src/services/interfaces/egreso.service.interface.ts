import { Egreso } from '../repositories/domain/egreso';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { DatosReporteEgresos } from './reportes/reportesFinancieros/reportesEgresos/egresos/datosReporteEgresos';

export interface EgresoServiceInterface {
  crearEgreso(egreso: Egreso, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEgresos(): Promise<Egreso[]>;
  obtenerEgresoPorId(id: number): Promise<Egreso | null>;
  anularEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteEgresos>;
}
