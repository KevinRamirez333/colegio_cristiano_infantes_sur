import { Egreso } from './domain/egreso';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

export interface EgresoRepository {
  crearEgreso(egreso: Egreso, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEgresosPorCiclo(idCiclo: number): Promise<Egreso[]>;
  obtenerEgresoPorId(id: number): Promise<Egreso | null>;
  anularEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idEgreso: number): Promise<HistorialAnulacion[]>;
  obtenerEgresosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<Egreso[]>;
}
