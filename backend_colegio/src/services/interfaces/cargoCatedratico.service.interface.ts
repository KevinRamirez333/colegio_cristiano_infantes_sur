import { CargoCatedratico } from '../repositories/domain/cargoCatedratico';

export interface CargoCatedraticoServiceInterface {
  obtenerCargosCatedratico(): Promise<CargoCatedratico[]>;
  vincularCargo(idCargo: number): Promise<void>;
  desvincularCargo(idCargo: number): Promise<void>;
}
