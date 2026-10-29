import { CargoCatedratico } from './domain/cargoCatedratico';
import { InfoAutorBitacora } from './domain/bitacora';

export interface CargoCatedraticoRepository {
  obtenerCargosCatedratico(): Promise<CargoCatedratico[]>;
  vincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desvincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void>;
  // La usa EmpleadoService para decidir, sin depender del nombre del cargo, si al
  // crear/editar un empleado debe marcarlo/desmarcarlo en la tabla catedraticos.
  esCargoCatedratico(idCargo: number): Promise<boolean>;
}
