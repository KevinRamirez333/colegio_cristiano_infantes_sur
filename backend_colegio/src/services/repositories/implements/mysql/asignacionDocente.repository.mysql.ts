import {
  AsignacionActivaDeClase,
  AsignacionDocenteRepository,
} from '../../asignacionDocente.repository';
import { AsignacionDocente } from '../../domain/asignacionDocente';
import connector from '../../../../common/persistence/persistence.mysql';

const SELECT_ASIGNACION = `SELECT
  a.id_asignacion, a.id_empleado,
  CONCAT(e.nombre, ' ', e.apellido) AS catedratico,
  a.id_materia, m.nombre AS materia,
  a.id_grado, g.nombre AS grado, n.nombre AS nivel,
  a.id_seccion, s.nombre AS seccion,
  a.id_ciclo,
  CASE WHEN a.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
  FROM asignaciones_docente a
  INNER JOIN empleados e ON a.id_empleado = e.id_empleado
  INNER JOIN materias m ON a.id_materia = m.id_materia
  INNER JOIN grados g ON a.id_grado = g.id_grado
  INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
  INNER JOIN secciones s ON a.id_seccion = s.id_seccion`;

export class AsignacionDocenteRepositoryMySQL implements AsignacionDocenteRepository {
  async crearAsignacion(asignacion: AsignacionDocente): Promise<number> {
    // Reasignar al mismo catedrático a la misma clase reactiva la fila existente
    // en vez de duplicarla, gracias al UNIQUE (id_empleado, id_materia, id_grado, id_seccion, id_ciclo).
    const query = `insert into asignaciones_docente (id_empleado, id_materia, id_grado, id_seccion, id_ciclo)
      values (?, ?, ?, ?, ?)
      on duplicate key update id_asignacion = LAST_INSERT_ID(id_asignacion), estado = 1`;
    const [result]: any = await connector.query(query, [
      asignacion.id_empleado,
      asignacion.id_materia,
      asignacion.id_grado,
      asignacion.id_seccion,
      asignacion.id_ciclo,
    ]);
    return result.insertId;
  }
  async obtenerAsignacionesPorCiclo(idCiclo: number): Promise<AsignacionDocente[]> {
    const query = `${SELECT_ASIGNACION} WHERE a.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerAsignacionesDeEmpleado(idEmpleado: number, idCiclo: number): Promise<AsignacionDocente[]> {
    const query = `${SELECT_ASIGNACION} WHERE a.id_empleado = ? AND a.id_ciclo = ?
      ORDER BY g.nombre, s.nombre, m.nombre`;
    const [rows]: any = await connector.query(query, [idEmpleado, idCiclo]);
    return rows;
  }
  async obtenerAsignacionPorId(id: number): Promise<AsignacionDocente | null> {
    const query = `${SELECT_ASIGNACION} WHERE a.id_asignacion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as AsignacionDocente;
  }
  async obtenerAsignacionActivaDeClase(
    idMateria: number,
    idGrado: number,
    idSeccion: number,
    idCiclo: number,
  ): Promise<AsignacionActivaDeClase | null> {
    const query = `SELECT a.id_asignacion, a.id_empleado, CONCAT(e.nombre, ' ', e.apellido) AS catedratico
      FROM asignaciones_docente a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.id_materia = ? AND a.id_grado = ? AND a.id_seccion = ? AND a.id_ciclo = ? AND a.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idMateria, idGrado, idSeccion, idCiclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as AsignacionActivaDeClase;
  }
  async actualizarAsignacion(id: number, asignacion: AsignacionDocente): Promise<void> {
    const query = `update asignaciones_docente
      set id_empleado = ?, id_materia = ?, id_grado = ?, id_seccion = ?
      where id_asignacion = ?`;
    await connector.query(query, [
      asignacion.id_empleado,
      asignacion.id_materia,
      asignacion.id_grado,
      asignacion.id_seccion,
      id,
    ]);
  }
  async activarAsignacion(id: number): Promise<void> {
    const query = 'update asignaciones_docente set estado = 1 where id_asignacion = ?';
    await connector.query(query, [id]);
  }
  async desactivarAsignacion(id: number): Promise<void> {
    const query = 'update asignaciones_docente set estado = 0 where id_asignacion = ?';
    await connector.query(query, [id]);
  }
}
