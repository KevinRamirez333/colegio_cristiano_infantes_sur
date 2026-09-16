import { Egreso } from './domain/egreso';

export interface EgresoRepository {
  crearEgreso(egreso: Egreso): Promise<number>;
  obtenerEgresos(): Promise<Egreso[]>;
  obtenerEgresoPorId(id: number): Promise<Egreso | null>;
  anularEgreso(id: number): Promise<void>;
  obtenerEgresosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<Egreso[]>;
}
