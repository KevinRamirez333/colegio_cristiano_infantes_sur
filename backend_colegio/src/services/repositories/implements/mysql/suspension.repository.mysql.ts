import { SuspensionRepository } from '../../suspension.repository';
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
  async obtenerSuspensiones(): Promise<Suspension[]> {
    const query = `SELECT s.id_suspension, s.id_alumno, s.id_ciclo, s.motivo, s.fecha_inicio, s.fecha_fin, s.observaciones,
      CASE WHEN s.estado = 1 THEN 'activa' ELSE 'anulada' END AS estado,
      a.nombre, a.apellido
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerSuspensionPorId(id: number): Promise<Suspension | null> {
    const query = `SELECT s.id_suspension, s.id_alumno, s.id_ciclo, s.motivo, s.fecha_inicio, s.fecha_fin, s.observaciones,
      CASE WHEN s.estado = 1 THEN 'activa' ELSE 'anulada' END AS estado,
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
    const query = 'update suspensiones set estado = 1 where id_suspension = ?';
    await connector.query(query, [id]);
  }
  async anularSuspension(id: number): Promise<void> {
    const query = 'update suspensiones set estado = 0 where id_suspension = ?';
    await connector.query(query, [id]);
  }
}
