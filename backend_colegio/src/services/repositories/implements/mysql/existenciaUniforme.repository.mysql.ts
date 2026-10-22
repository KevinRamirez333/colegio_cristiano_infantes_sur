import { ExistenciaUniformeRepository } from '../../existenciaUniforme.repository';
import { ExistenciaUniforme } from '../../domain/existenciaUniforme';
import connector from '../../../../common/persistence/persistence.mysql';

const QUERY_BASE = `SELECT ut.id_uniforme_talla, ut.id_uniforme, ut.id_talla, ut.existencias,
  CASE WHEN ut.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  u.nombre AS uniforme, u.monto,
  CASE WHEN u.estado = 1 THEN 'activo' ELSE 'inactivo' END AS uniforme_estado,
  t.nombre AS talla,
  CASE WHEN t.estado = 1 THEN 'activo' ELSE 'inactivo' END AS talla_estado
  FROM uniforme_talla ut
  INNER JOIN uniformes u ON u.id_uniforme = ut.id_uniforme
  INNER JOIN tallas t ON t.id_talla = ut.id_talla`;

export class ExistenciaUniformeRepositoryMySQL implements ExistenciaUniformeRepository {
  async crearExistencia(existencia: ExistenciaUniforme): Promise<number> {
    const query = 'insert into uniforme_talla (id_uniforme, id_talla, existencias) values (?, ?, ?)';
    const [result]: any = await connector.query(query, [
      existencia.id_uniforme,
      existencia.id_talla,
      existencia.existencias,
    ]);
    return result.insertId;
  }
  async obtenerExistencias(): Promise<ExistenciaUniforme[]> {
    const [rows]: any = await connector.query(QUERY_BASE);
    return rows;
  }
  async obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null> {
    const [rows]: any = await connector.query(`${QUERY_BASE} WHERE ut.id_uniforme_talla = ?`, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as ExistenciaUniforme;
  }
  async obtenerExistenciaPorUniformeYTalla(idUniforme: number, idTalla: number): Promise<ExistenciaUniforme | null> {
    const [rows]: any = await connector.query(`${QUERY_BASE} WHERE ut.id_uniforme = ? AND ut.id_talla = ?`, [
      idUniforme,
      idTalla,
    ]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as ExistenciaUniforme;
  }
  async actualizarExistencias(id: number, existencias: number): Promise<void> {
    const query = 'update uniforme_talla set existencias = ? where id_uniforme_talla = ?';
    await connector.query(query, [existencias, id]);
  }
  async activarExistencia(id: number): Promise<void> {
    const query = 'update uniforme_talla set estado = 1 where id_uniforme_talla = ?';
    await connector.query(query, [id]);
  }
  async desactivarExistencia(id: number): Promise<void> {
    const query = 'update uniforme_talla set estado = 0 where id_uniforme_talla = ?';
    await connector.query(query, [id]);
  }
  async existenciaTuvoVentas(id: number): Promise<boolean> {
    const query = 'SELECT 1 FROM detalle_pago_uniforme WHERE id_uniforme_talla = ? LIMIT 1';
    const [rows]: any = await connector.query(query, [id]);
    return rows.length > 0;
  }
}
