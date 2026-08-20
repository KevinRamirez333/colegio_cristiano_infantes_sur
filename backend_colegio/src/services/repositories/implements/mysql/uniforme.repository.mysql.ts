import { UniformeRepository } from '../../uniforme.repository';
import { Uniforme } from '../../domain/uniforme';
import connector from '../../../../common/persistence/persistence.mysql';

export class UniformeRepositoryMySQL implements UniformeRepository {
  async crearUniforme(uniforme: Uniforme): Promise<number> {
    const query = 'insert into uniformes (nombre, descripcion, monto, existencias) values (?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [uniforme.nombre, uniforme.descripcion, uniforme.monto, uniforme.existencias]);
    return result.insertId;
  }
  async obtenerUniformes(): Promise<Uniforme[]> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerUniformePorId(id: number): Promise<Uniforme | null> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes WHERE id_uniforme = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Uniforme;
  }
  async obtenerUniformePorNombre(nombre: string): Promise<Uniforme | null> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Uniforme;
  }
  async actualizarUniforme(id: number, uniforme: Uniforme): Promise<void> {
    const query = 'update uniformes set nombre = ?, descripcion = ?, monto = ?, existencias = ? where id_uniforme = ?';
    await connector.query(query, [uniforme.nombre, uniforme.descripcion, uniforme.monto, uniforme.existencias, id]);
  }
  async activarUniforme(id: number): Promise<void> {
    const query = 'update uniformes set estado = 1 where id_uniforme = ?';
    await connector.query(query, [id]);
  }
  async desactivarUniforme(id: number): Promise<void> {
    const query = 'update uniformes set estado = 0 where id_uniforme = ?';
    await connector.query(query, [id]);
  }
}
