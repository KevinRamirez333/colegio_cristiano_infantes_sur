import { CargoServiceInterface } from './interfaces/cargo.service.interface';
import { CargoRepository } from './repositories/cargo.repository';
import { Cargo } from './repositories/domain/cargo';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class CargoService implements CargoServiceInterface {
  constructor(private cargoRepository: CargoRepository) {}

  async crearCargo(cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!cargo.nombre) {
      throw new Error('El nombre del cargo es requerido');
    }
    return await this.cargoRepository.crearCargo(cargo, infoAutor);
  }
  async obtenerCargos(): Promise<Cargo[]> {
    return await this.cargoRepository.obtenerCargos();
  }
  async obtenerCargoPorId(id: number): Promise<Cargo | null> {
    if (!id) {
      throw new Error('El id del cargo es requerido');
    }
    return await this.cargoRepository.obtenerCargoPorId(id);
  }
  async actualizarCargo(id: number, cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !cargo.nombre) {
      throw new Error('Faltan datos para actualizar el cargo');
    }
    const cargoExistente = await this.cargoRepository.obtenerCargoPorId(id);
    if (!cargoExistente) {
      throw new ErrorNoEncontrado('Cargo no encontrado');
    }
    await this.cargoRepository.actualizarCargo(id, cargo, infoAutor);
  }
  async activarCargo(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del cargo es requerido');
    }
    const cargoExistente = await this.cargoRepository.obtenerCargoPorId(id);
    if (!cargoExistente) {
      throw new ErrorNoEncontrado('Cargo no encontrado');
    }
    await this.cargoRepository.activarCargo(id, infoAutor);
  }
  async desactivarCargo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del cargo es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el cargo');
    const cargoExistente = await this.cargoRepository.obtenerCargoPorId(id);
    if (!cargoExistente) {
      throw new ErrorNoEncontrado('Cargo no encontrado');
    }
    await this.cargoRepository.desactivarCargo(id, infoAutor, motivoLimpio);
  }
}
