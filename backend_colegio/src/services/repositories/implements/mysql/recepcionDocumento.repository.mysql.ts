import { RecepcionDocumentoFiltros, RecepcionDocumentoRepository } from '../../recepcionDocumento.repository';
import { RecepcionDocumento } from '../../domain/recepcionDocumento';
import connector from '../../../../common/persistence/persistence.mysql';

export class RecepcionDocumentoRepositoryMySQL implements RecepcionDocumentoRepository {
  async crearRecepcion(recepcion: RecepcionDocumento): Promise<number> {
    const query =
      'insert into recepcion_documentos (id_alumno, id_tipo_documento, id_ciclo, fecha_recepcion) values (?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      recepcion.id_alumno,
      recepcion.id_tipo_documento,
      recepcion.id_ciclo,
      recepcion.fecha_recepcion,
    ]);
    return result.insertId;
  }
  async obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]> {
    let query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.fecha_recepcion, r.estado,
      a.nombre, a.apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno`;
    const condiciones: string[] = [];
    const params: any[] = [];
    if (filtros?.id_alumno) {
      condiciones.push('r.id_alumno = ?');
      params.push(filtros.id_alumno);
    }
    if (filtros?.id_ciclo) {
      condiciones.push('r.id_ciclo = ?');
      params.push(filtros.id_ciclo);
    }
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null> {
    const query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.fecha_recepcion, r.estado,
      a.nombre, a.apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      WHERE r.id_recepcion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RecepcionDocumento;
  }
  async obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<RecepcionDocumento | null> {
    const query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.fecha_recepcion, r.estado,
      a.nombre, a.apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      WHERE r.id_alumno = ? AND r.id_tipo_documento = ? AND r.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [id_alumno, id_tipo_documento, id_ciclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RecepcionDocumento;
  }
  async editarRecepcion(id: number, recepcion: RecepcionDocumento): Promise<void> {
    const query = 'update recepcion_documentos set estado = ?, fecha_recepcion = ? where id_recepcion = ?';
    await connector.query(query, [recepcion.estado, recepcion.fecha_recepcion, id]);
  }
}
