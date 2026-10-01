import { SeccionRepository, SeccionSelector } from '../../seccion.repository';
import { Seccion } from '../../domain/seccion';
import connector from '../../../../common/persistence/persistence.mysql';

export class SeccionRepositoryMySQL implements SeccionRepository {
  async crearSeccion(seccion: Seccion): Promise<number> {
    const query = 'insert into secciones (nombre) values (?)';
    const [result]: any = await connector.query(query, [seccion.nombre]);
    return result.insertId;
  }
  async obtenerSecciones(): Promise<Seccion[]> {
    const query = `SELECT id_seccion, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM secciones`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerSeccionesSelector(): Promise<SeccionSelector[]> {
    const query = `SELECT id_seccion, nombre
      FROM secciones
      WHERE estado = 1
      ORDER BY nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerSeccionPorId(id: number): Promise<Seccion | null> {
    const query = `SELECT id_seccion, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM secciones WHERE id_seccion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Seccion;
  }
  async obtenerSeccionPorNombre(nombre: string): Promise<Seccion | null> {
    const query = `SELECT id_seccion, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM secciones WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Seccion;
  }
  async actualizarSeccion(id: number, seccion: Seccion): Promise<void> {
    const query = 'update secciones set nombre = ? where id_seccion = ?';
    await connector.query(query, [seccion.nombre, id]);
  }
  async activarSeccion(id: number): Promise<void> {
    const query = 'update secciones set estado = 1 where id_seccion = ?';
    await connector.query(query, [id]);
  }
  async desactivarSeccion(id: number): Promise<void> {
    const query = 'update secciones set estado = 0 where id_seccion = ?';
    await connector.query(query, [id]);
  }
}
