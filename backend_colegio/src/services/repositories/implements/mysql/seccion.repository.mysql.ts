import { SeccionRepository } from '../../seccion.repository';
import { Seccion } from '../../domain/seccion';
import connector from '../../../../common/persistence/persistence.mysql';

export class SeccionRepositoryMySQL implements SeccionRepository {
  async crearSeccion(seccion: Seccion): Promise<number> {
    const query = 'insert into secciones (id_grado, nombre, capacidad) values (?, ?, ?)';
    const [result]: any = await connector.query(query, [
      seccion.id_grado,
      seccion.nombre,
      seccion.capacidad,
    ]);
    return result.insertId;
  }
  async obtenerSecciones(): Promise<Seccion[]> {
    const query = `SELECT
      s.id_seccion, s.id_grado, s.nombre, s.capacidad,
      CASE WHEN s.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      g.nombre AS grado
      FROM secciones s
      INNER JOIN grados g ON s.id_grado = g.id_grado`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerSeccionPorId(id: number): Promise<Seccion | null> {
    const query = `SELECT
      s.id_seccion, s.id_grado, s.nombre, s.capacidad,
      CASE WHEN s.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      g.nombre AS grado
      FROM secciones s
      INNER JOIN grados g ON s.id_grado = g.id_grado
      WHERE s.id_seccion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Seccion;
  }
  async obtenerSeccionPorNombreYGrado(nombre: string, id_grado: number): Promise<Seccion | null> {
    const query = `SELECT
      s.id_seccion, s.id_grado, s.nombre, s.capacidad,
      CASE WHEN s.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      g.nombre AS grado
      FROM secciones s
      INNER JOIN grados g ON s.id_grado = g.id_grado
      WHERE s.nombre = ? AND s.id_grado = ?`;
    const [rows]: any = await connector.query(query, [nombre, id_grado]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Seccion;
  }
  async actualizarSeccion(id: number, seccion: Seccion): Promise<void> {
    const query = 'update secciones set id_grado = ?, nombre = ?, capacidad = ? where id_seccion = ?';
    await connector.query(query, [seccion.id_grado, seccion.nombre, seccion.capacidad, id]);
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
