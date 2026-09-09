import { Egreso } from '../repositories/domain/egreso';

export interface EgresoServiceInterface {
  crearEgreso(egreso: Egreso): Promise<number>;
  obtenerEgresos(): Promise<Egreso[]>;
  obtenerEgresoPorId(id: number): Promise<Egreso | null>;
  anularEgreso(id: number): Promise<void>;
}
