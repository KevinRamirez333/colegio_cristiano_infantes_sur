import { AlumnoInscritoFila, InscripcionRepository, TrasladoInscripcion } from '../../inscripcion.repository';
import { Inscripcion } from '../../domain/inscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

const SELECT_INSCRIPCION = `SELECT
  i.id_inscripcion, i.id_alumno, i.id_seccion, i.id_ciclo, i.fecha_inscripcion,
  CASE WHEN i.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(a.nombre, ' ', a.apellido) AS alumno,
  g.id_grado, g.nombre AS grado, s.nombre AS seccion, c.descripcion AS ciclo, c.anio AS anio_ciclo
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
  async obtenerInscripcionesActivasPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE s.id_grado = ? AND i.id_ciclo = ? AND i.estado = 1
      ORDER BY a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [idGrado, idCiclo]);
    return rows;
  }
  async obtenerInscripcionesActivasPorSeccionYCiclo(idSeccion: number, idCiclo: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE i.id_seccion = ? AND i.id_ciclo = ? AND i.estado = 1
      ORDER BY a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [idSeccion, idCiclo]);
    return rows;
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
  async registrarTraslado(
    idInscripcion: number,
    idSeccionOrigen: number,
    idSeccionDestino: number,
    observacion: string | null,
    fechaTraslado: string,
  ): Promise<void> {
    const query = `insert into traslados_inscripcion
      (id_inscripcion, id_seccion_origen, id_seccion_destino, observacion, fecha_traslado)
      values (?, ?, ?, ?, ?)`;
    await connector.query(query, [
      idInscripcion,
      idSeccionOrigen,
      idSeccionDestino,
      observacion,
      fechaTraslado,
    ]);
  }
  async obtenerTrasladosDeInscripcion(idInscripcion: number): Promise<TrasladoInscripcion[]> {
    const query = `SELECT
      t.id_traslado, t.id_inscripcion, t.observacion, t.fecha_traslado,
      go.nombre AS grado_origen, so.nombre AS seccion_origen,
      gd.nombre AS grado_destino, sd.nombre AS seccion_destino
      FROM traslados_inscripcion t
      INNER JOIN secciones so ON t.id_seccion_origen = so.id_seccion
      INNER JOIN grados go ON so.id_grado = go.id_grado
      INNER JOIN secciones sd ON t.id_seccion_destino = sd.id_seccion
      INNER JOIN grados gd ON sd.id_grado = gd.id_grado
      WHERE t.id_inscripcion = ?
      ORDER BY t.fecha_traslado DESC, t.id_traslado DESC`;
    const [rows]: any = await connector.query(query, [idInscripcion]);
    return rows;
  }
  async obtenerAlumnosInscritosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idSeccion: number | null,
  ): Promise<AlumnoInscritoFila[]> {
    const condicionSeccion = idSeccion !== null ? 'AND i.id_seccion = ?' : '';
    const query = `SELECT
      a.id_alumno, a.nombre, a.apellido, a.cui, a.fecha_nacimiento, a.genero, s.nombre AS seccion
      FROM inscripciones i
      INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
      INNER JOIN secciones s ON i.id_seccion = s.id_seccion
      WHERE s.id_grado = ? AND i.id_ciclo = ? AND i.estado = 1 ${condicionSeccion}
      ORDER BY s.nombre, a.nombre, a.apellido`;
    const params = idSeccion !== null ? [idGrado, idCiclo, idSeccion] : [idGrado, idCiclo];
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
