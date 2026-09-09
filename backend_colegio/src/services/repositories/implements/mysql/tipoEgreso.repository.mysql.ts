import { TipoEgresoRepository } from '../../tipoEgreso.repository';
import { TipoEgreso } from '../../domain/tipoEgreso';
import connector from '../../../../common/persistence/persistence.mysql';

export class TipoEgresoRepositoryMySQL implements TipoEgresoRepository {
  async crearTipoEgreso(tipo: TipoEgreso): Promise<number> {
    const query = 'insert into tipos_egreso (nombre) values (?)';
    const [result]: any = await connector.query(query, [tipo.nombre]);
    return result.insertId;
  }
  async obtenerTiposEgreso(): Promise<TipoEgreso[]> {
    const query = `SELECT id_tipo_egreso, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_egreso`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null> {
    const query = `SELECT id_tipo_egreso, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_egreso WHERE id_tipo_egreso = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEgreso;
  }
  async obtenerTipoEgresoPorNombre(nombre: string): Promise<TipoEgreso | null> {
    const query = `SELECT id_tipo_egreso, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_egreso WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEgreso;
  }
  async actualizarTipoEgreso(id: number, tipo: TipoEgreso): Promise<void> {
    const query = 'update tipos_egreso set nombre = ? where id_tipo_egreso = ?';
    await connector.query(query, [tipo.nombre, id]);
  }
  async activarTipoEgreso(id: number): Promise<void> {
    const query = 'update tipos_egreso set estado = 1 where id_tipo_egreso = ?';
    await connector.query(query, [id]);
  }
  async desactivarTipoEgreso(id: number): Promise<void> {
    const query = 'update tipos_egreso set estado = 0 where id_tipo_egreso = ?';
    await connector.query(query, [id]);
  }
}
