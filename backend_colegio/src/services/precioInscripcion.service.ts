import { PrecioInscripcionServiceInterface } from './interfaces/precioInscripcion.service.interface';
import { PrecioInscripcionRepository } from './repositories/precioInscripcion.repository';
import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from './repositories/domain/precioInscripcion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';

export class PrecioInscripcionService implements PrecioInscripcionServiceInterface {
  constructor(private precioInscripcionRepository: PrecioInscripcionRepository) {}

  async obtenerPrecios(idCiclo: number): Promise<PrecioInscripcionGrado[]> {
    if (!idCiclo) {
      throw new Error('El id_ciclo es requerido');
    }
    return await this.precioInscripcionRepository.obtenerPreciosPorCiclo(idCiclo);
  }

  async guardarPrecios(
    idGrados: number[],
    idCiclo: number,
    monto: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    if (!Array.isArray(idGrados) || idGrados.length === 0 || !idCiclo) {
      throw new Error('El grado (o grados) y el ciclo son requeridos');
    }
    if (monto === undefined || monto === null || Number(monto) < 0) {
      throw new Error('El monto debe ser mayor o igual a 0');
    }
    await this.precioInscripcionRepository.guardarPrecios(idGrados, idCiclo, Number(monto), infoAutor, motivo);
  }

  async cambiarEstado(idPrecioInscripcion: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idPrecioInscripcion) {
      throw new Error('El id del precio de inscripción es requerido');
    }
    if (typeof activo !== 'boolean') {
      throw new Error('El campo activo es requerido y debe ser booleano');
    }
    await this.precioInscripcionRepository.cambiarEstado(idPrecioInscripcion, activo, infoAutor);
  }

  async obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]> {
    if (!idPrecioInscripcion) {
      throw new Error('El id del precio de inscripción es requerido');
    }
    return await this.precioInscripcionRepository.obtenerHistorialPrecio(idPrecioInscripcion);
  }
}
