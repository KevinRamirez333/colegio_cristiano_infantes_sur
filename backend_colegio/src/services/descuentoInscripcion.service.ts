import { DescuentoInscripcionServiceInterface } from './interfaces/descuentoInscripcion.service.interface';
import { DescuentoInscripcionRepository } from './repositories/descuentoInscripcion.repository';
import { DescuentoInscripcion, HistorialDescuentoInscripcion } from './repositories/domain/descuentoInscripcion';

export class DescuentoInscripcionService implements DescuentoInscripcionServiceInterface {
  constructor(private descuentoInscripcionRepository: DescuentoInscripcionRepository) {}

  async obtenerDescuento(idCiclo: number): Promise<DescuentoInscripcion> {
    if (!idCiclo) {
      throw new Error('El id_ciclo es requerido');
    }
    return await this.descuentoInscripcionRepository.obtenerPorCiclo(idCiclo);
  }

  async guardarDescuento(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    if (!idCiclo) {
      throw new Error('El id_ciclo es requerido');
    }
    if (montoDescuento === undefined || montoDescuento === null || Number(montoDescuento) < 0) {
      throw new Error('El monto del descuento debe ser mayor o igual a 0');
    }
    await this.descuentoInscripcionRepository.guardar(
      idCiclo,
      fechaLimite,
      Number(montoDescuento),
      idUsuario,
      motivo,
      fechaModificacion,
    );
  }

  async obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]> {
    if (!idCiclo) {
      throw new Error('El id_ciclo es requerido');
    }
    return await this.descuentoInscripcionRepository.obtenerHistorial(idCiclo);
  }
}
