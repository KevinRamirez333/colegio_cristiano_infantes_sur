import { BalanceFinancieroRepository, ConceptoMontoBalance } from '../../balanceFinanciero.repository';
import connector from '../../../../common/persistence/persistence.mysql';

async function obtenerTotal(query: string, valores: unknown[]): Promise<number> {
  const [rows]: any = await connector.query(query, valores);
  return Number(rows[0]?.total ?? 0);
}

export class BalanceFinancieroRepositoryMySQL implements BalanceFinancieroRepository {
  async obtenerIngresosPorConcepto(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ConceptoMontoBalance[]> {
    const valores = [idCiclo, fechaInicio, fechaFin];

    const [mensualidades, inscripciones, uniformes, libros, actividades] = await Promise.all([
      obtenerTotal(
        `SELECT COALESCE(SUM(total), 0) AS total FROM pagos_mensualidades
         WHERE estado = 1 AND id_ciclo = ? AND fecha BETWEEN ? AND ?`,
        valores,
      ),
      obtenerTotal(
        `SELECT COALESCE(SUM(total), 0) AS total FROM pago_inscripciones
         WHERE estado = 1 AND id_ciclo = ? AND fecha BETWEEN ? AND ?`,
        valores,
      ),
      obtenerTotal(
        `SELECT COALESCE(SUM(total), 0) AS total FROM pagos_uniformes
         WHERE estado = 1 AND id_ciclo = ? AND fecha BETWEEN ? AND ?`,
        valores,
      ),
      obtenerTotal(
        `SELECT COALESCE(SUM(total), 0) AS total FROM pagos_libros
         WHERE estado = 1 AND id_ciclo = ? AND fecha BETWEEN ? AND ?`,
        valores,
      ),
      obtenerTotal(
        `SELECT COALESCE(SUM(total), 0) AS total FROM pagos_actividades
         WHERE estado = 1 AND id_ciclo = ? AND fecha BETWEEN ? AND ?`,
        valores,
      ),
    ]);

    return [
      { concepto: 'Mensualidades', monto: mensualidades },
      { concepto: 'Inscripciones', monto: inscripciones },
      { concepto: 'Uniformes', monto: uniformes },
      { concepto: 'Venta de Libros', monto: libros },
      { concepto: 'Actividades Escolares', monto: actividades },
    ];
  }

  async obtenerEgresosPorConcepto(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ConceptoMontoBalance[]> {
    const valores = [idCiclo, fechaInicio, fechaFin];

    const [sueldos, egresos] = await Promise.all([
      obtenerTotal(
        `SELECT COALESCE(SUM(dp.salario_liquido), 0) AS total
         FROM planillas p
         INNER JOIN detalle_planilla dp ON dp.id_planilla = p.id_planilla
         WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha_pago BETWEEN ? AND ?`,
        valores,
      ),
      obtenerTotal(
        `SELECT COALESCE(SUM(monto), 0) AS total FROM egresos
         WHERE estado = 1 AND id_ciclo = ? AND fecha BETWEEN ? AND ?`,
        valores,
      ),
    ]);

    return [
      { concepto: 'Planilla / Sueldos', monto: sueldos },
      { concepto: 'Egresos Operativos', monto: egresos },
    ];
  }
}
