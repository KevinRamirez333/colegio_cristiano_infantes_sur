import { PrecioInscripcionServiceInterface } from './interfaces/precioInscripcion.service.interface';
import { PrecioInscripcionRepository } from './repositories/precioInscripcion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from './repositories/domain/precioInscripcion';
import { resolverIdCicloActivo } from '../common/utils/resolverCicloActivo';

export class PrecioInscripcionService implements PrecioInscripcionServiceInterface {
  constructor(
    private precioInscripcionRepository: PrecioInscripcionRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  // Los precios de inscripción siempre se consultan/editan sobre el ciclo activo: el
  // frontend ya no pide ni muestra el ciclo (solo puede haber uno activo a la vez), así
  // que si no llega un id_ciclo explícito se resuelve con resolverIdCicloActivo().
  async obtenerPrecios(idCiclo?: number | null): Promise<PrecioInscripcionGrado[]> {
    const id = await resolverIdCicloActivo(this.cicloEscolarRepository, idCiclo);
    return await this.precioInscripcionRepository.obtenerPreciosPorCiclo(id);
  }

  async guardarPrecios(
    idGrados: number[],
    idCiclo: number | null | undefined,
    monto: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    if (!Array.isArray(idGrados) || idGrados.length === 0) {
      throw new Error('El grado (o grados) son requeridos');
    }
    if (monto === undefined || monto === null || Number(monto) < 0) {
      throw new Error('El monto debe ser mayor o igual a 0');
    }
    const id = await resolverIdCicloActivo(this.cicloEscolarRepository, idCiclo);
    await this.precioInscripcionRepository.guardarPrecios(
      idGrados,
      id,
      Number(monto),
      idUsuario,
      motivo,
      fechaModificacion,
    );
  }

  async cambiarEstado(idPrecioInscripcion: number, activo: boolean): Promise<void> {
    if (!idPrecioInscripcion) {
      throw new Error('El id del precio de inscripción es requerido');
    }
    if (typeof activo !== 'boolean') {
      throw new Error('El campo activo es requerido y debe ser booleano');
    }
    await this.precioInscripcionRepository.cambiarEstado(idPrecioInscripcion, activo);
  }

  async obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]> {
    if (!idPrecioInscripcion) {
      throw new Error('El id del precio de inscripción es requerido');
    }
    return await this.precioInscripcionRepository.obtenerHistorialPrecio(idPrecioInscripcion);
  }
}
