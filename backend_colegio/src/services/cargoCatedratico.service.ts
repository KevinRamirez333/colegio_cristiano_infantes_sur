import { CargoCatedraticoServiceInterface } from './interfaces/cargoCatedratico.service.interface';
import { CargoCatedraticoRepository } from './repositories/cargoCatedratico.repository';
import { CargoRepository } from './repositories/cargo.repository';
import { CargoCatedratico } from './repositories/domain/cargoCatedratico';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class CargoCatedraticoService implements CargoCatedraticoServiceInterface {
  constructor(
    private cargoCatedraticoRepository: CargoCatedraticoRepository,
    private cargoRepository: CargoRepository,
  ) {}

  async obtenerCargosCatedratico(): Promise<CargoCatedratico[]> {
    return await this.cargoCatedraticoRepository.obtenerCargosCatedratico();
  }
  async vincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idCargo) {
      throw new Error('El id del cargo es requerido');
    }
    const cargo = await this.cargoRepository.obtenerCargoPorId(idCargo);
    if (!cargo) {
      throw new ErrorNoEncontrado('Cargo no encontrado');
    }
    await this.cargoCatedraticoRepository.vincularCargo(idCargo, infoAutor);
  }
  async desvincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idCargo) {
      throw new Error('El id del cargo es requerido');
    }
    const cargo = await this.cargoRepository.obtenerCargoPorId(idCargo);
    if (!cargo) {
      throw new ErrorNoEncontrado('Cargo no encontrado');
    }
    await this.cargoCatedraticoRepository.desvincularCargo(idCargo, infoAutor);
  }
}
