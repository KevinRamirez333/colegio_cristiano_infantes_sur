import { FilaSuspensionParaReporte, SuspensionRepository } from '../../suspension.repository';
import { Suspension } from '../../domain/suspension';
import connector from '../../../../common/persistence/persistence.mysql';

export class SuspensionRepositoryMySQL implements SuspensionRepository {
  async crearSuspension(suspension: Suspension): Promise<number> {
    const query =
      'insert into suspensiones (id_alumno, id_ciclo, motivo, fecha_inicio, fecha_fin, observaciones) values (?, ?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      suspension.id_alumno,
      suspension.id_ciclo,
      suspension.motivo,
      suspension.fecha_inicio,
      suspension.fecha_fin,
      suspension.observaciones,
    ]);
    return result.insertId;
  }
  // Sincroniza a 'finalizada' las suspensiones activas cuya fecha_fin ya pasó,
  // comparando contra CURDATE() del propio servidor de BD (no la fecha del
  // navegador de quien consulta). Se corre antes de cada SELECT en vez de con
  // un cron: así el dato siempre queda correcto sin depender de que exista un
  // proceso programado corriendo en el servicio de backend en la nube. El
  // WHERE usa idx_susp_estado_fecha, así que si no hay nada vencido esto es
  // una búsqueda indexada, no un recorrido de toda la tabla.
  private async sincronizarFinalizadas(): Promise<void> {
    const query = `UPDATE suspensiones SET estado = 'finalizada' WHERE estado = 'activa' AND fecha_fin < CURDATE()`;
    await connector.query(query);
  }
  async obtenerSuspensionesPorCiclo(idCiclo: number): Promise<Suspension[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT s.id_suspension, s.id_alumno, s.id_ciclo, s.motivo, s.fecha_inicio, s.fecha_fin, s.observaciones, s.estado,
      a.nombre, a.apellido
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno
      WHERE s.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerSuspensionPorId(id: number): Promise<Suspension | null> {
    await this.sincronizarFinalizadas();
    const query = `SELECT s.id_suspension, s.id_alumno, s.id_ciclo, s.motivo, s.fecha_inicio, s.fecha_fin, s.observaciones, s.estado,
      a.nombre, a.apellido
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno
      WHERE s.id_suspension = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Suspension;
  }
  async editarSuspension(id: number, suspension: Suspension): Promise<void> {
    const query = 'update suspensiones set motivo = ?, fecha_inicio = ?, fecha_fin = ?, observaciones = ? where id_suspension = ?';
    await connector.query(query, [suspension.motivo, suspension.fecha_inicio, suspension.fecha_fin, suspension.observaciones, id]);
  }
  async activarSuspension(id: number): Promise<void> {
    const query = `update suspensiones set estado = 'activa' where id_suspension = ?`;
    await connector.query(query, [id]);
  }
  async anularSuspension(id: number): Promise<void> {
    const query = `update suspensiones set estado = 'anulada' where id_suspension = ?`;
    await connector.query(query, [id]);
  }
  // "Por periodo" trae las suspensiones VIGENTES en el rango, no solo las creadas
  // dentro de él: una suspensión que inició antes del rango pero sigue activa
  // durante el rango también debe salir en el reporte (condición de traslape).
  async obtenerSuspensionesParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaSuspensionParaReporte[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT CONCAT(a.nombre, ' ', a.apellido) AS alumno, s.motivo, s.fecha_inicio, s.fecha_fin, s.estado
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno
      WHERE s.fecha_inicio <= ? AND s.fecha_fin >= ?
      ORDER BY s.fecha_inicio, a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [fechaFin, fechaInicio]);
    return rows;
  }
}
