import { BalanceFinancieroServiceInterface } from './interfaces/balanceFinanciero.service.interface';
import { DatosReporteBalance } from './interfaces/reportes/reportesFinancieros/balanceFinanciero/datosReporteBalance';
import { BalanceFinancieroRepository } from './repositories/balanceFinanciero.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class BalanceFinancieroService implements BalanceFinancieroServiceInterface {
  constructor(
    private balanceFinancieroRepository: BalanceFinancieroRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteBalance> {
    if (!fechaInicio) {
      throw new Error('La fecha de inicio es requerida');
    }
    if (!fechaFin) {
      throw new Error('La fecha de fin es requerida');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha de inicio no puede ser mayor a la fecha de fin');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
    }

    const [desgloseIngresos, desgloseEgresos] = await Promise.all([
      this.balanceFinancieroRepository.obtenerIngresosPorConcepto(fechaInicio, fechaFin, idCiclo),
      this.balanceFinancieroRepository.obtenerEgresosPorConcepto(fechaInicio, fechaFin, idCiclo),
    ]);

    const totalIngresos = desgloseIngresos.reduce((acumulado, item) => acumulado + item.monto, 0);
    const totalEgresos = desgloseEgresos.reduce((acumulado, item) => acumulado + item.monto, 0);

    return {
      ingresos: { desglose: desgloseIngresos, total: totalIngresos },
      egresos: { desglose: desgloseEgresos, total: totalEgresos },
      balanceNeto: totalIngresos - totalEgresos,
      ciclo,
    };
  }
}
