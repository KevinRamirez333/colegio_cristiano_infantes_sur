import { ActividadRepository, FilaActividadParaReporte } from '../../actividad.repository';
import { Actividad } from '../../domain/actividad';
import connector from '../../../../common/persistence/persistence.mysql';

export class ActividadRepositoryMySQL implements ActividadRepository {
  async crearActividad(actividad: Actividad): Promise<number> {
    const query =
      'insert into actividades (nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, id_ciclo) values (?, ?, ?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      actividad.nombre,
      actividad.descripcion,
      actividad.tipo,
      actividad.monto,
      actividad.fecha_actividad,
      actividad.hora_inicio,
      actividad.id_ciclo,
    ]);
    return result.insertId;
  }
  // Sincroniza a 'finalizada' las actividades activas cuya fecha ya pasó,
  // comparando contra CURDATE() del propio servidor de BD (no la fecha del
  // navegador de quien consulta). Se corre antes de cada SELECT en vez de con
  // un cron, igual que suspensiones: así el dato siempre queda correcto sin
  // depender de un proceso programado corriendo en el servicio de backend en
  // la nube. El WHERE usa idx_activ_estado_fecha, así que si no hay nada
  // vencido esto es una búsqueda indexada, no un recorrido de toda la tabla.
  private async sincronizarFinalizadas(): Promise<void> {
    const query = `UPDATE actividades SET estado = 'finalizada' WHERE estado = 'activa' AND fecha_actividad < CURDATE()`;
    await connector.query(query);
  }
  async obtenerActividadesPorCiclo(idCiclo: number): Promise<Actividad[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT id_actividad, id_ciclo, nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, estado
      FROM actividades WHERE id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerActividadPorId(id: number): Promise<Actividad | null> {
    await this.sincronizarFinalizadas();
    const query = `SELECT id_actividad, id_ciclo, nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, estado
      FROM actividades WHERE id_actividad = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Actividad;
  }
  async actualizarActividad(id: number, actividad: Actividad): Promise<void> {
    const query =
      'update actividades set nombre = ?, descripcion = ?, tipo = ?, monto = ?, fecha_actividad = ?, hora_inicio = ? where id_actividad = ?';
    await connector.query(query, [
      actividad.nombre,
      actividad.descripcion,
      actividad.tipo,
      actividad.monto,
      actividad.fecha_actividad,
      actividad.hora_inicio,
      id,
    ]);
  }
  async activarActividad(id: number): Promise<void> {
    const query = `update actividades set estado = 'activa' where id_actividad = ?`;
    await connector.query(query, [id]);
  }
  async anularActividad(id: number): Promise<void> {
    const query = `update actividades set estado = 'anulada' where id_actividad = ?`;
    await connector.query(query, [id]);
  }
  async obtenerActividadesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaActividadParaReporte[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT nombre, tipo, fecha_actividad, hora_inicio, monto, estado
      FROM actividades
      WHERE id_ciclo = ? AND fecha_actividad BETWEEN ? AND ?
      ORDER BY fecha_actividad, hora_inicio`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
