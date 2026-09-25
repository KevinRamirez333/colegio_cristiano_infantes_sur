import { AdelantoRepository } from '../../adelanto.repository';
import { Adelanto } from '../../domain/adelanto';
import connector from '../../../../common/persistence/persistence.mysql';

export class AdelantoRepositoryMySQL implements AdelantoRepository {
  async crear(adelanto: Adelanto): Promise<number> {
    const query = `insert into adelantos
      (id_empleado, id_ciclo, fecha, monto_total, saldo_pendiente, motivo)
      values (?, ?, ?, ?, ?, ?)`;
    const values = [
      adelanto.id_empleado,
      adelanto.id_ciclo,
      adelanto.fecha,
      adelanto.monto_total,
      adelanto.monto_total,
      adelanto.motivo,
    ];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async obtenerAdelantosPorCiclo(idCiclo: number): Promise<Adelanto[]> {
    const query = `SELECT
      a.id_adelanto, a.id_empleado, a.id_ciclo, a.fecha, a.monto_total, a.saldo_pendiente, a.estado, a.motivo,
      e.nombre, e.apellido
      FROM adelantos a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerAdelantoPorId(id: number): Promise<Adelanto | null> {
    const query = `SELECT
      a.id_adelanto, a.id_empleado, a.id_ciclo, a.fecha, a.monto_total, a.saldo_pendiente, a.estado, a.motivo,
      e.nombre, e.apellido
      FROM adelantos a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.id_adelanto = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Adelanto;
  }
  async obtenerPendientesPorEmpleado(idEmpleado: number): Promise<Adelanto[]> {
    const query = `SELECT id_adelanto, id_empleado, id_ciclo, fecha, monto_total, saldo_pendiente, estado
      FROM adelantos
      WHERE id_empleado = ? AND estado = 'pendiente'
      ORDER BY fecha ASC`;
    const [rows]: any = await connector.query(query, [idEmpleado]);
    return rows;
  }
  async obtenerSaldoPendienteTotalPorEmpleado(
    idEmpleado: number,
    excluirId?: number,
  ): Promise<number> {
    const query = excluirId
      ? `SELECT COALESCE(SUM(saldo_pendiente), 0) AS total FROM adelantos
         WHERE id_empleado = ? AND estado = 'pendiente' AND id_adelanto != ?`
      : `SELECT COALESCE(SUM(saldo_pendiente), 0) AS total FROM adelantos
         WHERE id_empleado = ? AND estado = 'pendiente'`;
    const values = excluirId ? [idEmpleado, excluirId] : [idEmpleado];
    const [rows]: any = await connector.query(query, values);
    return Number(rows[0].total);
  }
  async actualizar(id: number, adelanto: Adelanto): Promise<void> {
    const query = `update adelantos set
      id_empleado = ?, monto_total = ?, saldo_pendiente = ?, fecha = ?, motivo = ?
      where id_adelanto = ?`;
    const values = [
      adelanto.id_empleado,
      adelanto.monto_total,
      adelanto.monto_total,
      adelanto.fecha,
      adelanto.motivo,
      id,
    ];
    await connector.query(query, values);
  }
  async actualizarSaldo(
    id: number,
    nuevoSaldo: number,
    nuevoEstado: 'pendiente' | 'descontado',
  ): Promise<void> {
    const query = 'update adelantos set saldo_pendiente = ?, estado = ? where id_adelanto = ?';
    await connector.query(query, [nuevoSaldo, nuevoEstado, id]);
  }
  async anular(id: number): Promise<void> {
    const query = "update adelantos set estado = 'anulado' where id_adelanto = ?";
    await connector.query(query, [id]);
  }
  async obtenerAdelantosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<Adelanto[]> {
    const query = `SELECT
      a.id_adelanto, a.id_empleado, a.id_ciclo, a.fecha, a.monto_total, a.saldo_pendiente, a.estado, a.motivo,
      e.nombre, e.apellido
      FROM adelantos a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.estado IN ('pendiente', 'descontado') AND a.id_ciclo = ? AND a.fecha BETWEEN ? AND ?
      ORDER BY a.fecha ASC, a.id_adelanto ASC`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
