import { CicloEscolarRepository } from '../../cicloEscolar.repository';
import { CicloEscolar } from '../../domain/cicloEscolar';
import connector from '../../../../common/persistence/persistence.mysql';

export class CicloEscolarRepositoryMySQL implements CicloEscolarRepository {
  async crear(ciclo: CicloEscolar): Promise<number> {
    const query =
      'insert into ciclo_escolar (anio, descripcion, fecha_inicio, fecha_fin) values (?, ?, ?, ?)';
    const values = [ciclo.anio, ciclo.descripcion ?? null, ciclo.fecha_inicio, ciclo.fecha_fin];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async obtenerCiclos(): Promise<CicloEscolar[]> {
    const query = `SELECT id_ciclo, anio, descripcion, fecha_inicio, fecha_fin,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'cerrado' END AS estado
      FROM ciclo_escolar`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCicloPorId(id: number): Promise<CicloEscolar | null> {
    const query = `SELECT id_ciclo, anio, descripcion, fecha_inicio, fecha_fin,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'cerrado' END AS estado
      FROM ciclo_escolar WHERE id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as CicloEscolar;
  }
  async obtenerCicloActivo(): Promise<CicloEscolar | null> {
    const query = `SELECT id_ciclo, anio, descripcion, fecha_inicio, fecha_fin,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'cerrado' END AS estado
      FROM ciclo_escolar WHERE estado = 1 LIMIT 1`;
    const [rows]: any = await connector.query(query);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as CicloEscolar;
  }
  async actualizarCiclo(id: number, ciclo: CicloEscolar): Promise<void> {
    const query =
      'update ciclo_escolar set anio = ?, descripcion = ?, fecha_inicio = ?, fecha_fin = ? where id_ciclo = ?';
    const values = [ciclo.anio, ciclo.descripcion ?? null, ciclo.fecha_inicio, ciclo.fecha_fin, id];
    await connector.query(query, values);
  }
  async cerrarCiclo(id: number): Promise<void> {
    const query = 'update ciclo_escolar set estado = 0 where id_ciclo = ?';
    await connector.query(query, [id]);
  }
  async reabrirCiclo(id: number): Promise<void> {
    const query = 'update ciclo_escolar set estado = 1 where id_ciclo = ?';
    await connector.query(query, [id]);
  }
  async cerrarTodosMenos(id: number | null): Promise<void> {
    if (id === null) {
      const query = 'update ciclo_escolar set estado = 0 where estado = 1';
      await connector.query(query);
      return;
    }
    const query = 'update ciclo_escolar set estado = 0 where estado = 1 and id_ciclo != ?';
    await connector.query(query, [id]);
  }
}
