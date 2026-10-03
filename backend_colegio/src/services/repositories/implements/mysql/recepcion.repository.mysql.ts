import { FilaTurnoRecepcionReporte, RecepcionRepository } from '../../recepcion.repository';
import { RecepcionSemanal } from '../../domain/recepcionSemanal';
import { DetalleRecepcion } from '../../domain/detalleRecepcion';
import connector from '../../../../common/persistence/persistence.mysql';

export class RecepcionRepositoryMySQL implements RecepcionRepository {
  async crearRecepcion(recepcion: RecepcionSemanal): Promise<number> {
    const query =
      'insert into recepcion_semanal (id_ciclo, semana_inicio, semana_fin) values (?, ?, ?)';
    const values = [recepcion.id_ciclo, recepcion.semana_inicio, recepcion.semana_fin];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  // Sincroniza a 'finalizado' las semanas activas cuya semana_fin ya pasó,
  // comparando contra CURDATE() del propio servidor de BD (no la fecha del
  // navegador de quien consulta). Se corre antes de cada SELECT en vez de con
  // un cron, mismo criterio que suspension.repository.mysql.ts. El WHERE usa
  // idx_recep_estado_fecha, así que si no hay nada vencido esto es una
  // búsqueda indexada, no un recorrido de toda la tabla.
  private async sincronizarFinalizadas(): Promise<void> {
    const query = `UPDATE recepcion_semanal SET estado = 'finalizado' WHERE estado = 'activo' AND semana_fin < CURDATE()`;
    await connector.query(query);
  }
  async obtenerRecepcionesPorCiclo(idCiclo: number): Promise<RecepcionSemanal[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT rs.id_recepcion, rs.id_ciclo, rs.semana_inicio, rs.semana_fin, rs.estado,
      CAST(ce.anio AS CHAR) AS ciclo
      FROM recepcion_semanal rs
      INNER JOIN ciclo_escolar ce ON rs.id_ciclo = ce.id_ciclo
      WHERE rs.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null> {
    await this.sincronizarFinalizadas();
    const query = `SELECT rs.id_recepcion, rs.id_ciclo, rs.semana_inicio, rs.semana_fin, rs.estado,
      CAST(ce.anio AS CHAR) AS ciclo
      FROM recepcion_semanal rs
      INNER JOIN ciclo_escolar ce ON rs.id_ciclo = ce.id_ciclo
      WHERE rs.id_recepcion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RecepcionSemanal;
  }
  async actualizarRecepcion(id: number, recepcion: RecepcionSemanal): Promise<void> {
    const query =
      'update recepcion_semanal set id_ciclo = ?, semana_inicio = ?, semana_fin = ? where id_recepcion = ?';
    const values = [recepcion.id_ciclo, recepcion.semana_inicio, recepcion.semana_fin, id];
    await connector.query(query, values);
  }
  async activarRecepcion(id: number): Promise<void> {
    const query = `update recepcion_semanal set estado = 'activo' where id_recepcion = ?`;
    await connector.query(query, [id]);
  }
  async anularRecepcion(id: number): Promise<void> {
    const query = `update recepcion_semanal set estado = 'anulado' where id_recepcion = ?`;
    await connector.query(query, [id]);
  }
  async obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]> {
    const query = `SELECT dr.id_detalle, dr.id_recepcion, dr.id_empleado, dr.turno,
      CASE WHEN dr.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      e.nombre AS nombreCatedratico, e.apellido AS apellidoCatedratico
      FROM detalle_recepcion dr
      INNER JOIN catedraticos c ON dr.id_empleado = c.id_empleado
      INNER JOIN empleados e ON c.id_empleado = e.id_empleado
      WHERE dr.id_recepcion = ?`;
    const [rows]: any = await connector.query(query, [idRecepcion]);
    return rows;
  }
  async asignarCatedraticoARecepcion(
    idRecepcion: number,
    idEmpleado: number,
    turno: string,
  ): Promise<void> {
    const query = `insert into detalle_recepcion (id_recepcion, id_empleado, turno) values (?, ?, ?)
      on duplicate key update estado = 1, turno = VALUES(turno)`;
    await connector.query(query, [idRecepcion, idEmpleado, turno]);
  }
  async desvincularCatedraticoDeRecepcion(idRecepcion: number, idEmpleado: number): Promise<void> {
    const query =
      'update detalle_recepcion set estado = 0 where id_recepcion = ? and id_empleado = ?';
    await connector.query(query, [idRecepcion, idEmpleado]);
  }
  async obtenerTurnosParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaTurnoRecepcionReporte[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT rs.id_recepcion, rs.semana_inicio, rs.semana_fin, e.nombre, e.apellido, dr.turno
      FROM recepcion_semanal rs
      INNER JOIN detalle_recepcion dr ON dr.id_recepcion = rs.id_recepcion AND dr.estado = 1
      INNER JOIN catedraticos c ON dr.id_empleado = c.id_empleado
      INNER JOIN empleados e ON c.id_empleado = e.id_empleado
      WHERE rs.estado IN ('activo', 'finalizado') AND rs.semana_inicio <= ? AND rs.semana_fin >= ?
      ORDER BY rs.semana_inicio, e.apellido, e.nombre`;
    const [rows]: any = await connector.query(query, [fechaFin, fechaInicio]);
    return rows;
  }
}
