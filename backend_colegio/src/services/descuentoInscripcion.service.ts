import { DescuentoInscripcionServiceInterface } from './interfaces/descuentoInscripcion.service.interface';
import { DescuentoInscripcionRepository } from './repositories/descuentoInscripcion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { DescuentoInscripcion, HistorialDescuentoInscripcion } from './repositories/domain/descuentoInscripcion';
import { resolverIdCicloActivo } from '../common/utils/resolverCicloActivo';

export class DescuentoInscripcionService implements DescuentoInscripcionServiceInterface {
  constructor(
    private descuentoInscripcionRepository: DescuentoInscripcionRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  // El descuento por pronto pago siempre se consulta/edita sobre el ciclo activo: el
  // frontend ya no pide ni muestra el ciclo (solo puede haber uno activo a la vez), así
  // que si no llega un id_ciclo explícito se resuelve con resolverIdCicloActivo().
  async obtenerDescuento(idCiclo?: number | null): Promise<DescuentoInscripcion> {
    const id = await resolverIdCicloActivo(this.cicloEscolarRepository, idCiclo);
    return await this.descuentoInscripcionRepository.obtenerPorCiclo(id);
  }

  async guardarDescuento(
    idCiclo: number | null | undefined,
    fechaLimite: string | null,
    montoDescuento: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    if (montoDescuento === undefined || montoDescuento === null || Number(montoDescuento) < 0) {
      throw new Error('El monto del descuento debe ser mayor o igual a 0');
    }
    const id = await resolverIdCicloActivo(this.cicloEscolarRepository, idCiclo);
    await this.descuentoInscripcionRepository.guardar(
      id,
      fechaLimite,
      Number(montoDescuento),
      idUsuario,
      motivo,
      fechaModificacion,
    );
  }

  async obtenerHistorial(idCiclo?: number | null): Promise<HistorialDescuentoInscripcion[]> {
    const id = await resolverIdCicloActivo(this.cicloEscolarRepository, idCiclo);
    return await this.descuentoInscripcionRepository.obtenerHistorial(id);
  }
}
