import { DocumentoRepository } from '../../documento.repository';
import { Documento } from '../../domain/documento';
import connector from '../../../../common/persistence/persistence.mysql';

export class DocumentoRepositoryMySQL implements DocumentoRepository {
  async crearDocumento(documento: Documento): Promise<number> {
    const query = 'insert into documentos_entrega (nombre, descripcion) values (?, ?)';
    const [result]: any = await connector.query(query, [documento.nombre, documento.descripcion]);
    return result.insertId;
  }
  async obtenerDocumentos(): Promise<Documento[]> {
    const query = `SELECT id_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM documentos_entrega`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerDocumentoPorId(id: number): Promise<Documento | null> {
    const query = `SELECT id_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM documentos_entrega WHERE id_documento = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Documento;
  }
  async obtenerDocumentoPorNombre(nombre: string): Promise<Documento | null> {
    const query = `SELECT id_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM documentos_entrega WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Documento;
  }
  async actualizarDocumento(id: number, documento: Documento): Promise<void> {
    const query = 'update documentos_entrega set nombre = ?, descripcion = ? where id_documento = ?';
    await connector.query(query, [documento.nombre, documento.descripcion, id]);
  }
  async activarDocumento(id: number): Promise<void> {
    const query = 'update documentos_entrega set estado = 1 where id_documento = ?';
    await connector.query(query, [id]);
  }
  async desactivarDocumento(id: number): Promise<void> {
    const query = 'update documentos_entrega set estado = 0 where id_documento = ?';
    await connector.query(query, [id]);
  }
}
