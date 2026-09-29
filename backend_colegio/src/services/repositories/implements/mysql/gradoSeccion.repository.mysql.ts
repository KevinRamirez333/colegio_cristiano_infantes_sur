import { GradoSeccionRepository } from '../../gradoSeccion.repository';
import { GradoSeccion } from '../../domain/gradoSeccion';
import connector from '../../../../common/persistence/persistence.mysql';

// inscritos: cantidad de inscripciones activas de esta sección (LEFT JOIN porque una
// sección recién creada no tiene ninguna todavía). capacidad - inscritos = cupo disponible.
const SELECT_GRADO_SECCION = `SELECT
  gs.id_grado_seccion, gs.id_grado, g.nombre AS grado, n.nombre AS nivel,
  gs.id_seccion, s.nombre AS seccion, gs.id_ciclo, gs.capacidad,
  CASE WHEN gs.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  COALESCE(insc.total, 0) AS inscritos
  FROM grado_seccion gs
  INNER JOIN grados g ON gs.id_grado = g.id_grado
  INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
  INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
  LEFT JOIN (
    SELECT id_grado_seccion, COUNT(*) AS total
    FROM inscripciones
    WHERE estado = 1
    GROUP BY id_grado_seccion
  ) insc ON insc.id_grado_seccion = gs.id_grado_seccion`;

export class GradoSeccionRepositoryMySQL implements GradoSeccionRepository {
  async crear(gradoSeccion: GradoSeccion): Promise<number> {
    const query = 'insert into grado_seccion (id_grado, id_seccion, id_ciclo, capacidad) values (?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      gradoSeccion.id_grado,
      gradoSeccion.id_seccion,
      gradoSeccion.id_ciclo,
      gradoSeccion.capacidad,
    ]);
    return result.insertId;
  }
  async obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]> {
    const query = `${SELECT_GRADO_SECCION} WHERE gs.id_ciclo = ? ORDER BY g.nombre, s.nombre`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<GradoSeccion[]> {
    const query = `${SELECT_GRADO_SECCION} WHERE gs.id_grado = ? AND gs.id_ciclo = ? ORDER BY s.nombre`;
    const [rows]: any = await connector.query(query, [idGrado, idCiclo]);
    return rows;
  }
  async obtenerPorId(id: number): Promise<GradoSeccion | null> {
    const query = `${SELECT_GRADO_SECCION} WHERE gs.id_grado_seccion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as GradoSeccion;
  }
  async obtenerPorGradoSeccionYCiclo(
    idGrado: number,
    idSeccion: number,
    idCiclo: number,
  ): Promise<GradoSeccion | null> {
    const query = `${SELECT_GRADO_SECCION} WHERE gs.id_grado = ? AND gs.id_seccion = ? AND gs.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idGrado, idSeccion, idCiclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as GradoSeccion;
  }
  async actualizarCapacidad(id: number, capacidad: number): Promise<void> {
    const query = 'update grado_seccion set capacidad = ? where id_grado_seccion = ?';
    await connector.query(query, [capacidad, id]);
  }
  async activar(id: number): Promise<void> {
    const query = 'update grado_seccion set estado = 1 where id_grado_seccion = ?';
    await connector.query(query, [id]);
  }
  async desactivar(id: number): Promise<void> {
    const query = 'update grado_seccion set estado = 0 where id_grado_seccion = ?';
    await connector.query(query, [id]);
  }
}
