import { EditorialRepository } from '../../editorial.repository';
import { Editorial } from '../../domain/editorial';
import connector from '../../../../common/persistence/persistence.mysql';

export class EditorialRepositoryMySQL implements EditorialRepository {
  async crearEditorial(editorial: Editorial): Promise<number> {
    const query = 'insert into editorial_libro (nombre) values (?)';
    const [result]: any = await connector.query(query, [editorial.nombre]);
    return result.insertId;
  }
  async obtenerEditoriales(): Promise<Editorial[]> {
    const query = `SELECT id_editorial, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM editorial_libro`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEditorialPorId(id: number): Promise<Editorial | null> {
    const query = `SELECT id_editorial, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM editorial_libro WHERE id_editorial = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Editorial;
  }
  async obtenerEditorialPorNombre(nombre: string): Promise<Editorial | null> {
    const query = `SELECT id_editorial, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM editorial_libro WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Editorial;
  }
  async actualizarEditorial(id: number, editorial: Editorial): Promise<void> {
    const query = 'update editorial_libro set nombre = ? where id_editorial = ?';
    await connector.query(query, [editorial.nombre, id]);
  }
  async activarEditorial(id: number): Promise<void> {
    const query = 'update editorial_libro set estado = 1 where id_editorial = ?';
    await connector.query(query, [id]);
  }
  async desactivarEditorial(id: number): Promise<void> {
    const query = 'update editorial_libro set estado = 0 where id_editorial = ?';
    await connector.query(query, [id]);
  }
}
