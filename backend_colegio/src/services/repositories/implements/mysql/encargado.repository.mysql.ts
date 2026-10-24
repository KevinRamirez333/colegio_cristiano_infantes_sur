import { EncargadoGradoFila, EncargadoRepository, EncargadoSelector } from '../../encargado.repository';
import { Encargado } from '../../domain/encargado';
import { AlumnoDeEncargado } from '../../domain/alumnoDeEncargado';
import connector from '../../../../common/persistence/persistence.mysql';

export class EncargadoRepositoryMySQL implements EncargadoRepository {
  async crearEncargado(encargado: Encargado): Promise<number> {
    const query = 'insert into encargados (nombre, apellido, dpi, telefono, direccion) values (?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      encargado.nombre,
      encargado.apellido,
      encargado.dpi,
      encargado.telefono ?? null,
      encargado.direccion ?? null,
    ]);
    return result.insertId;
  }
  async obtenerEncargados(): Promise<Encargado[]> {
    const query = `SELECT e.id_encargado, e.nombre, e.apellido, e.dpi, e.telefono, e.direccion,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
       FROM alumno_encargado ae JOIN alumnos al ON al.id_alumno = ae.id_alumno
       WHERE ae.id_encargado = e.id_encargado AND ae.estado = 1) AS alumnos
      FROM encargados e`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEncargadosSelector(): Promise<EncargadoSelector[]> {
    const query = `SELECT id_encargado, nombre, apellido, telefono
      FROM encargados
      WHERE estado = 1
      ORDER BY nombre, apellido`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEncargadoPorId(id: number): Promise<Encargado | null> {
    const query = `SELECT e.id_encargado, e.nombre, e.apellido, e.dpi, e.telefono, e.direccion,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
       FROM alumno_encargado ae JOIN alumnos al ON al.id_alumno = ae.id_alumno
       WHERE ae.id_encargado = e.id_encargado AND ae.estado = 1) AS alumnos
      FROM encargados e WHERE e.id_encargado = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Encargado;
  }
  async actualizarEncargado(id: number, encargado: Encargado): Promise<void> {
    const query =
      'update encargados set nombre = ?, apellido = ?, dpi = ?, telefono = ?, direccion = ? where id_encargado = ?';
    await connector.query(query, [
      encargado.nombre,
      encargado.apellido,
      encargado.dpi,
      encargado.telefono ?? null,
      encargado.direccion ?? null,
      id,
    ]);
  }
  async activarEncargado(id: number): Promise<void> {
    const query = 'update encargados set estado = 1 where id_encargado = ?';
    await connector.query(query, [id]);
  }
  async desactivarEncargado(id: number): Promise<void> {
    const query = 'update encargados set estado = 0 where id_encargado = ?';
    await connector.query(query, [id]);
  }
  async obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]> {
    const query = `SELECT al.id_alumno, al.nombre, al.apellido,
      CASE WHEN ae.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM alumno_encargado ae
      INNER JOIN alumnos al ON al.id_alumno = ae.id_alumno
      WHERE ae.id_encargado = ?`;
    const [rows]: any = await connector.query(query, [idEncargado]);
    return rows;
  }
  async existeVinculoActivo(idAlumno: string, idEncargado: number): Promise<boolean> {
    const query = `SELECT 1
      FROM alumno_encargado ae
      INNER JOIN encargados e ON e.id_encargado = ae.id_encargado
      WHERE ae.id_alumno = ? AND ae.id_encargado = ? AND ae.estado = 1 AND e.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idEncargado]);
    return rows.length > 0;
  }
  async obtenerEncargadosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idGradoSeccion: number | null,
  ): Promise<EncargadoGradoFila[]> {
    const condicionSeccion = idGradoSeccion !== null ? 'AND i.id_grado_seccion = ?' : '';
    const query = `SELECT
      a.id_alumno, a.nombre AS alumno_nombre, a.apellido AS alumno_apellido, s.nombre AS seccion,
      e.id_encargado, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido, e.telefono, e.direccion
      FROM inscripciones i
      INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
      INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
      INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
      LEFT JOIN alumno_encargado ae ON ae.id_alumno = a.id_alumno AND ae.estado = 1
      LEFT JOIN encargados e ON e.id_encargado = ae.id_encargado AND e.estado = 1
      WHERE gs.id_grado = ? AND gs.id_ciclo = ? AND i.estado = 1 ${condicionSeccion}
      ORDER BY s.nombre, e.apellido, e.nombre, a.nombre, a.apellido`;
    const params = idGradoSeccion !== null ? [idGrado, idCiclo, idGradoSeccion] : [idGrado, idCiclo];
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
