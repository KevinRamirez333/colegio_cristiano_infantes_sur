import { InscripcionRepository } from '../../inscripcion.repository';
import { Inscripcion } from '../../domain/inscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

const SELECT_INSCRIPCION = `SELECT
  i.id_inscripcion, i.id_alumno, i.id_seccion, i.id_ciclo, i.fecha_inscripcion,
  CASE WHEN i.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(a.nombre, ' ', a.apellido) AS alumno,
  g.nombre AS grado, s.nombre AS seccion, c.descripcion AS ciclo
  FROM inscripciones i
  INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
  INNER JOIN secciones s ON i.id_seccion = s.id_seccion
  INNER JOIN grados g ON s.id_grado = g.id_grado
  INNER JOIN ciclo_escolar c ON i.id_ciclo = c.id_ciclo`;

export class InscripcionRepositoryMySQL implements InscripcionRepository {
  async crearOReactivarInscripcion(
    idAlumno: string,
    idSeccion: number,
    idCiclo: number,
    fechaInscripcion: string,
  ): Promise<number> {
    const query = `insert into inscripciones (id_alumno, id_seccion, id_ciclo, fecha_inscripcion, estado)
      values (?, ?, ?, ?, 1)
      on duplicate key update id_seccion = VALUES(id_seccion), fecha_inscripcion = VALUES(fecha_inscripcion), estado = 1`;
    await connector.query(query, [idAlumno, idSeccion, idCiclo, fechaInscripcion]);
    const [rows]: any = await connector.query(
      'select id_inscripcion from inscripciones where id_alumno = ? and id_ciclo = ?',
      [idAlumno, idCiclo],
    );
    return rows[0].id_inscripcion;
  }
  async obtenerInscripcionesPorCiclo(idCiclo: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE i.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerInscripcionPorId(id: number): Promise<Inscripcion | null> {
    const query = `${SELECT_INSCRIPCION} WHERE i.id_inscripcion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Inscripcion;
  }
  async obtenerInscripcionActivaDeAlumnoEnCiclo(
    idAlumno: string,
    idCiclo: number,
  ): Promise<Inscripcion | null> {
    const query = `${SELECT_INSCRIPCION} WHERE i.id_alumno = ? AND i.id_ciclo = ? AND i.estado = 1 LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idCiclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Inscripcion;
  }
  async actualizarSeccion(id: number, idSeccion: number): Promise<void> {
    const query = 'update inscripciones set id_seccion = ? where id_inscripcion = ?';
    await connector.query(query, [idSeccion, id]);
  }
  async activarInscripcion(id: number): Promise<void> {
    const query = 'update inscripciones set estado = 1 where id_inscripcion = ?';
    await connector.query(query, [id]);
  }
  async desactivarInscripcion(id: number): Promise<void> {
    const query = 'update inscripciones set estado = 0 where id_inscripcion = ?';
    await connector.query(query, [id]);
  }
}
