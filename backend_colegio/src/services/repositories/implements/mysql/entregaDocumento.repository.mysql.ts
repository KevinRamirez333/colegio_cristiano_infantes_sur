import {
  EntregaDocumentoFiltros,
  EntregaDocumentoRepository,
  FilaEntregaParaReporte,
} from '../../entregaDocumento.repository';
import { EntregaDocumento } from '../../domain/entregaDocumento';
import connector from '../../../../common/persistence/persistence.mysql';

export class EntregaDocumentoRepositoryMySQL implements EntregaDocumentoRepository {
  async crearEntrega(entrega: EntregaDocumento): Promise<number> {
    const query =
      'insert into entrega_documentos (id_alumno, id_tipo_documento, id_ciclo, id_empleado, id_encargado, fecha_entrega) values (?, ?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      entrega.id_alumno,
      entrega.id_tipo_documento,
      entrega.id_ciclo,
      entrega.id_empleado,
      entrega.id_encargado,
      entrega.fecha_entrega,
    ]);
    return result.insertId;
  }
  async obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]> {
    let query = `SELECT e.id_entrega, e.id_alumno, e.id_tipo_documento, e.id_ciclo, e.id_empleado, e.id_encargado,
      e.fecha_entrega, e.estado,
      CASE WHEN e.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido,
      emp.nombre AS nombre_empleado, emp.apellido AS apellido_empleado
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      JOIN empleados emp ON emp.id_empleado = e.id_empleado`;
    const condiciones: string[] = [];
    const params: any[] = [];
    if (filtros?.id_alumno) {
      condiciones.push('e.id_alumno = ?');
      params.push(filtros.id_alumno);
    }
    if (filtros?.id_ciclo) {
      condiciones.push('e.id_ciclo = ?');
      params.push(filtros.id_ciclo);
    }
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
  async obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null> {
    const query = `SELECT e.id_entrega, e.id_alumno, e.id_tipo_documento, e.id_ciclo, e.id_empleado, e.id_encargado,
      e.fecha_entrega, e.estado,
      CASE WHEN e.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido,
      emp.nombre AS nombre_empleado, emp.apellido AS apellido_empleado
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      JOIN empleados emp ON emp.id_empleado = e.id_empleado
      WHERE e.id_entrega = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as EntregaDocumento;
  }
  async obtenerEntregaPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<EntregaDocumento | null> {
    const query = `SELECT e.id_entrega, e.id_alumno, e.id_tipo_documento, e.id_ciclo, e.id_empleado, e.id_encargado,
      e.fecha_entrega, e.estado,
      CASE WHEN e.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      WHERE e.id_alumno = ? AND e.id_tipo_documento = ? AND e.id_ciclo = ? AND e.activo = 1`;
    const [rows]: any = await connector.query(query, [id_alumno, id_tipo_documento, id_ciclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as EntregaDocumento;
  }
  async editarEntrega(id: number, entrega: EntregaDocumento): Promise<void> {
    const query = 'update entrega_documentos set estado = ?, fecha_entrega = ? where id_entrega = ?';
    await connector.query(query, [entrega.estado, entrega.fecha_entrega, id]);
  }
  async anularEntrega(id: number): Promise<void> {
    const query = 'update entrega_documentos set activo = 0 where id_entrega = ?';
    await connector.query(query, [id]);
  }
  async activarEntrega(id: number): Promise<void> {
    const query = 'update entrega_documentos set activo = 1 where id_entrega = ?';
    await connector.query(query, [id]);
  }
  async obtenerEntregasParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaEntregaParaReporte[]> {
    const query = `SELECT
      CONCAT(emp.nombre, ' ', emp.apellido) AS entregado_por,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      CONCAT(enc.nombre, ' ', enc.apellido) AS encargado,
      t.nombre AS documento, e.fecha_entrega, e.estado
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      JOIN tipo_documento t ON t.id_tipo_documento = e.id_tipo_documento
      JOIN empleados emp ON emp.id_empleado = e.id_empleado
      JOIN encargados enc ON enc.id_encargado = e.id_encargado
      WHERE e.id_ciclo = ? AND e.activo = 1 AND e.fecha_entrega BETWEEN ? AND ?
      ORDER BY a.nombre, a.apellido, t.nombre`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
