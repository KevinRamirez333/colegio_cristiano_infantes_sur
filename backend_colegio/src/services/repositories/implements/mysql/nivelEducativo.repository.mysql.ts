import { NivelEducativoRepository } from '../../nivelEducativo.repository';
import { NivelEducativo } from '../../domain/nivelEducativo';
import connector from '../../../../common/persistence/persistence.mysql';

export class NivelEducativoRepositoryMySQL implements NivelEducativoRepository {
  async crearNivel(nivel: NivelEducativo): Promise<number> {
    const query = 'insert into nivel_educativo (nombre, monto_mensual) values (?, ?)';
    const [result]: any = await connector.query(query, [nivel.nombre, nivel.monto_mensual]);
    return result.insertId;
  }
  async obtenerNiveles(): Promise<NivelEducativo[]> {
    const query = `SELECT id_nivel, nombre, monto_mensual,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM nivel_educativo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerNivelPorId(id: number): Promise<NivelEducativo | null> {
    const query = `SELECT id_nivel, nombre, monto_mensual,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM nivel_educativo WHERE id_nivel = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as NivelEducativo;
  }
  async obtenerNivelPorNombre(nombre: string): Promise<NivelEducativo | null> {
    const query = `SELECT id_nivel, nombre, monto_mensual,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM nivel_educativo WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as NivelEducativo;
  }
  async actualizarNivel(id: number, nivel: NivelEducativo): Promise<void> {
    const query = 'update nivel_educativo set nombre = ?, monto_mensual = ? where id_nivel = ?';
    await connector.query(query, [nivel.nombre, nivel.monto_mensual, id]);
  }
  async activarNivel(id: number): Promise<void> {
    const query = 'update nivel_educativo set estado = 1 where id_nivel = ?';
    await connector.query(query, [id]);
  }
  async desactivarNivel(id: number): Promise<void> {
    const query = 'update nivel_educativo set estado = 0 where id_nivel = ?';
    await connector.query(query, [id]);
  }
}
