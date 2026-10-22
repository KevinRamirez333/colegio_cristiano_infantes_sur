import { TallaRepository } from '../../talla.repository';
import { Talla } from '../../domain/talla';
import connector from '../../../../common/persistence/persistence.mysql';

export class TallaRepositoryMySQL implements TallaRepository {
  async crearTalla(talla: Talla): Promise<number> {
    const query = 'insert into tallas (nombre) values (?)';
    const [result]: any = await connector.query(query, [talla.nombre]);
    return result.insertId;
  }
  async obtenerTallas(): Promise<Talla[]> {
    const query = `SELECT id_talla, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tallas`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTallaPorId(id: number): Promise<Talla | null> {
    const query = `SELECT id_talla, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tallas WHERE id_talla = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Talla;
  }
  async obtenerTallaPorNombre(nombre: string): Promise<Talla | null> {
    const query = `SELECT id_talla, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tallas WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Talla;
  }
  async actualizarTalla(id: number, talla: Talla): Promise<void> {
    const query = 'update tallas set nombre = ? where id_talla = ?';
    await connector.query(query, [talla.nombre, id]);
  }
  async activarTalla(id: number): Promise<void> {
    const query = 'update tallas set estado = 1 where id_talla = ?';
    await connector.query(query, [id]);
  }
  async desactivarTalla(id: number): Promise<void> {
    const query = 'update tallas set estado = 0 where id_talla = ?';
    await connector.query(query, [id]);
  }
  async tallaTuvoVentas(id: number): Promise<boolean> {
    const query = `SELECT 1 FROM detalle_pago_uniforme d
      INNER JOIN uniforme_talla ut ON ut.id_uniforme_talla = d.id_uniforme_talla
      WHERE ut.id_talla = ? LIMIT 1`;
    const [rows]: any = await connector.query(query, [id]);
    return rows.length > 0;
  }
}
