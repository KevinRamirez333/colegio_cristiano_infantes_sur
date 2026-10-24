import {
  FilaRecepcionParaReporte,
  RecepcionDocumentoFiltros,
  RecepcionDocumentoRepository,
} from '../../recepcionDocumento.repository';
import { RecepcionDocumento } from '../../domain/recepcionDocumento';
import connector from '../../../../common/persistence/persistence.mysql';

export class RecepcionDocumentoRepositoryMySQL implements RecepcionDocumentoRepository {
  async crearRecepcion(recepcion: RecepcionDocumento): Promise<number> {
    const query =
      'insert into recepcion_documentos (id_alumno, id_tipo_documento, id_ciclo, id_encargado, fecha_recepcion, estado) values (?, ?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      recepcion.id_alumno,
      recepcion.id_tipo_documento,
      recepcion.id_ciclo,
      recepcion.id_encargado,
      recepcion.fecha_recepcion,
      recepcion.estado,
    ]);
    return result.insertId;
  }
  async obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]> {
    let query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.id_encargado, r.fecha_recepcion, r.estado,
      CASE WHEN r.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN encargados e ON e.id_encargado = r.id_encargado`;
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
    const query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.id_encargado, r.fecha_recepcion, r.estado,
      CASE WHEN r.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN encargados e ON e.id_encargado = r.id_encargado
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
    const query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.id_encargado, r.fecha_recepcion, r.estado,
      CASE WHEN r.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN encargados e ON e.id_encargado = r.id_encargado
      WHERE r.id_alumno = ? AND r.id_tipo_documento = ? AND r.id_ciclo = ? AND r.activo = 1`;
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
  async anularRecepcion(id: number): Promise<void> {
    const query = 'update recepcion_documentos set activo = 0 where id_recepcion = ?';
    await connector.query(query, [id]);
  }
  async activarRecepcion(id: number): Promise<void> {
    const query = 'update recepcion_documentos set activo = 1 where id_recepcion = ?';
    await connector.query(query, [id]);
  }
  async obtenerRecepcionesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaRecepcionParaReporte[]> {
    const query = `SELECT CONCAT(a.nombre, ' ', a.apellido) AS alumno, t.nombre AS documento, r.fecha_recepcion, r.estado
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN tipo_documento t ON t.id_tipo_documento = r.id_tipo_documento
      WHERE r.id_ciclo = ? AND r.activo = 1 AND r.fecha_recepcion BETWEEN ? AND ?
      ORDER BY a.nombre, a.apellido, t.nombre`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
