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
  async obtenerActividades(): Promise<Actividad[]> {
    const query = `SELECT id_actividad, id_ciclo, nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio,
      CASE WHEN estado = 1 THEN 'activa' ELSE 'anulada' END AS estado
      FROM actividades`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerActividadPorId(id: number): Promise<Actividad | null> {
    const query = `SELECT id_actividad, id_ciclo, nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio,
      CASE WHEN estado = 1 THEN 'activa' ELSE 'anulada' END AS estado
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
    const query = 'update actividades set estado = 1 where id_actividad = ?';
    await connector.query(query, [id]);
  }
  async anularActividad(id: number): Promise<void> {
    const query = 'update actividades set estado = 0 where id_actividad = ?';
    await connector.query(query, [id]);
  }
  async obtenerActividadesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaActividadParaReporte[]> {
    const query = `SELECT nombre, tipo, fecha_actividad, hora_inicio, monto,
      CASE WHEN estado = 1 THEN 'activa' ELSE 'anulada' END AS estado
      FROM actividades
      WHERE id_ciclo = ? AND fecha_actividad BETWEEN ? AND ?
      ORDER BY fecha_actividad, hora_inicio`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
