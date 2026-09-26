import { AlumnoInscritoFila, InscripcionRepository, TrasladoInscripcion } from '../../inscripcion.repository';
import { Inscripcion } from '../../domain/inscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

const SELECT_INSCRIPCION = `SELECT
  i.id_inscripcion, i.id_alumno, i.id_grado_seccion, i.fecha_inscripcion,
  CASE WHEN i.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(a.nombre, ' ', a.apellido) AS alumno,
  gs.id_grado, g.nombre AS grado, s.nombre AS seccion,
  gs.id_ciclo, c.descripcion AS ciclo, c.anio AS anio_ciclo
  FROM inscripciones i
  INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
  INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
  INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
  INNER JOIN grados g ON gs.id_grado = g.id_grado
  INNER JOIN ciclo_escolar c ON gs.id_ciclo = c.id_ciclo`;

export class InscripcionRepositoryMySQL implements InscripcionRepository {
  // Sin id_ciclo propio en `inscripciones` ya no se puede usar `ON DUPLICATE KEY`
  // sobre un UNIQUE(id_alumno, id_ciclo) para reactivar; se busca la fila del
  // ciclo (vía JOIN a grado_seccion) a mano dentro de una transacción.
  async crearOReactivarInscripcion(
    idAlumno: string,
    idGradoSeccion: number,
    idCiclo: number,
    fechaInscripcion: string,
  ): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [existentes]: any = await conexion.query(
        `SELECT i.id_inscripcion FROM inscripciones i
         INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
         WHERE i.id_alumno = ? AND gs.id_ciclo = ? FOR UPDATE`,
        [idAlumno, idCiclo],
      );
      let idInscripcion: number;
      if (existentes.length > 0) {
        idInscripcion = existentes[0].id_inscripcion;
        await conexion.query(
          'update inscripciones set id_grado_seccion = ?, fecha_inscripcion = ?, estado = 1 where id_inscripcion = ?',
          [idGradoSeccion, fechaInscripcion, idInscripcion],
        );
      } else {
        const [resultado]: any = await conexion.query(
          'insert into inscripciones (id_alumno, id_grado_seccion, fecha_inscripcion, estado) values (?, ?, ?, 1)',
          [idAlumno, idGradoSeccion, fechaInscripcion],
        );
        idInscripcion = resultado.insertId;
      }
      await conexion.commit();
      return idInscripcion;
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async obtenerInscripcionesPorCiclo(idCiclo: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE gs.id_ciclo = ?`;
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
    const query = `${SELECT_INSCRIPCION} WHERE i.id_alumno = ? AND gs.id_ciclo = ? AND i.estado = 1 LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idCiclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Inscripcion;
  }
  async obtenerInscripcionesActivasPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE gs.id_grado = ? AND gs.id_ciclo = ? AND i.estado = 1
      ORDER BY a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [idGrado, idCiclo]);
    return rows;
  }
  async obtenerInscripcionesActivasPorGradoSeccion(idGradoSeccion: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE i.id_grado_seccion = ? AND i.estado = 1
      ORDER BY a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [idGradoSeccion]);
    return rows;
  }
  async actualizarGradoSeccion(id: number, idGradoSeccion: number): Promise<void> {
    const query = 'update inscripciones set id_grado_seccion = ? where id_inscripcion = ?';
    await connector.query(query, [idGradoSeccion, id]);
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
    idGradoSeccionOrigen: number,
    idGradoSeccionDestino: number,
    observacion: string | null,
    fechaTraslado: string,
  ): Promise<void> {
    const query = `insert into traslados_inscripcion
      (id_inscripcion, id_grado_seccion_origen, id_grado_seccion_destino, observacion, fecha_traslado)
      values (?, ?, ?, ?, ?)`;
    await connector.query(query, [
      idInscripcion,
      idGradoSeccionOrigen,
      idGradoSeccionDestino,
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
      INNER JOIN grado_seccion gso ON t.id_grado_seccion_origen = gso.id_grado_seccion
      INNER JOIN secciones so ON gso.id_seccion = so.id_seccion
      INNER JOIN grados go ON gso.id_grado = go.id_grado
      INNER JOIN grado_seccion gsd ON t.id_grado_seccion_destino = gsd.id_grado_seccion
      INNER JOIN secciones sd ON gsd.id_seccion = sd.id_seccion
      INNER JOIN grados gd ON gsd.id_grado = gd.id_grado
      WHERE t.id_inscripcion = ?
      ORDER BY t.fecha_traslado DESC, t.id_traslado DESC`;
    const [rows]: any = await connector.query(query, [idInscripcion]);
    return rows;
  }
  async obtenerAlumnosInscritosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idGradoSeccion: number | null,
  ): Promise<AlumnoInscritoFila[]> {
    const condicionSeccion = idGradoSeccion !== null ? 'AND i.id_grado_seccion = ?' : '';
    const query = `SELECT
      a.id_alumno, a.nombre, a.apellido, a.cui, a.fecha_nacimiento, a.genero, s.nombre AS seccion
      FROM inscripciones i
      INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
      INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
      INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
      WHERE gs.id_grado = ? AND gs.id_ciclo = ? AND i.estado = 1 ${condicionSeccion}
      ORDER BY s.nombre, a.nombre, a.apellido`;
    const params = idGradoSeccion !== null ? [idGrado, idCiclo, idGradoSeccion] : [idGrado, idCiclo];
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
