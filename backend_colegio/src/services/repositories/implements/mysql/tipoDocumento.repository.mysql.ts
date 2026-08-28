import { TipoDocumentoRepository } from '../../tipoDocumento.repository';
import { TipoDocumento } from '../../domain/tipoDocumento';
import connector from '../../../../common/persistence/persistence.mysql';

export class TipoDocumentoRepositoryMySQL implements TipoDocumentoRepository {
  async crearTipoDocumento(tipoDocumento: TipoDocumento): Promise<number> {
    const query = 'insert into tipo_documento (nombre, descripcion) values (?, ?)';
    const [result]: any = await connector.query(query, [tipoDocumento.nombre, tipoDocumento.descripcion]);
    return result.insertId;
  }
  async obtenerTiposDocumento(): Promise<TipoDocumento[]> {
    const query = `SELECT id_tipo_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_documento`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoDocumentoPorId(id: number): Promise<TipoDocumento | null> {
    const query = `SELECT id_tipo_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_documento WHERE id_tipo_documento = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoDocumento;
  }
  async obtenerTipoDocumentoPorNombre(nombre: string): Promise<TipoDocumento | null> {
    const query = `SELECT id_tipo_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_documento WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoDocumento;
  }
  async actualizarTipoDocumento(id: number, tipoDocumento: TipoDocumento): Promise<void> {
    const query = 'update tipo_documento set nombre = ?, descripcion = ? where id_tipo_documento = ?';
    await connector.query(query, [tipoDocumento.nombre, tipoDocumento.descripcion, id]);
  }
  async activarTipoDocumento(id: number): Promise<void> {
    const query = 'update tipo_documento set estado = 1 where id_tipo_documento = ?';
    await connector.query(query, [id]);
  }
  async desactivarTipoDocumento(id: number): Promise<void> {
    const query = 'update tipo_documento set estado = 0 where id_tipo_documento = ?';
    await connector.query(query, [id]);
  }
}
