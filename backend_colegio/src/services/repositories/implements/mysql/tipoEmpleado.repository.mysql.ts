import { TipoEmpleadoRepository } from '../../tipoEmpleado.repository';
import { TipoEmpleado } from '../../domain/tipoEmpleado';
import connector from '../../../../common/persistence/persistence.mysql';

export class TipoEmpleadoRepositoryMySQL implements TipoEmpleadoRepository {
  async crearTipoEmpleado(tipo: TipoEmpleado): Promise<number> {
    const query = 'insert into tipos_empleado (nombre) values (?)';
    const [result]: any = await connector.query(query, [tipo.nombre]);
    return result.insertId;
  }
  async obtenerTiposEmpleado(): Promise<TipoEmpleado[]> {
    const query = `SELECT id_tipo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_empleado`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null> {
    const query = `SELECT id_tipo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_empleado WHERE id_tipo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEmpleado;
  }
  async actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void> {
    const query = 'update tipos_empleado set nombre = ? where id_tipo = ?';
    await connector.query(query, [tipo.nombre, id]);
  }
  async activarTipoEmpleado(id: number): Promise<void> {
    const query = 'update tipos_empleado set estado = 1 where id_tipo = ?';
    await connector.query(query, [id]);
  }
  async desactivarTipoEmpleado(id: number): Promise<void> {
    const query = 'update tipos_empleado set estado = 0 where id_tipo = ?';
    await connector.query(query, [id]);
  }
}
