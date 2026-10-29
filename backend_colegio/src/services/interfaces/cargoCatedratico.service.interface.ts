import { CargoCatedratico } from '../repositories/domain/cargoCatedratico';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface CargoCatedraticoServiceInterface {
  obtenerCargosCatedratico(): Promise<CargoCatedratico[]>;
  vincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desvincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
}
