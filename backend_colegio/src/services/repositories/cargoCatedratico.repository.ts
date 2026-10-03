import { CargoCatedratico } from './domain/cargoCatedratico';

export interface CargoCatedraticoRepository {
  obtenerCargosCatedratico(): Promise<CargoCatedratico[]>;
  vincularCargo(idCargo: number): Promise<void>;
  desvincularCargo(idCargo: number): Promise<void>;
  // La usa EmpleadoService para decidir, sin depender del nombre del cargo, si al
  // crear/editar un empleado debe marcarlo/desmarcarlo en la tabla catedraticos.
  esCargoCatedratico(idCargo: number): Promise<boolean>;
}
