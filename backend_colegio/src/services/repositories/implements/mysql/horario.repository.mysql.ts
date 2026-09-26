import { ChoqueHorario, FiltroHorarioReporte, FilaHorarioReporte, HorarioRepository } from '../../horario.repository';
import { Horario } from '../../domain/horario';
import connector from '../../../../common/persistence/persistence.mysql';

const SELECT_HORARIO = `SELECT
  h.id_horario, h.id_asignacion,
  CONCAT(e.nombre, ' ', e.apellido) AS catedratico,
  m.nombre AS materia, g.nombre AS grado, s.nombre AS seccion,
  h.dia, h.hora_inicio, h.hora_fin,
  CASE WHEN h.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
  FROM horarios h
  INNER JOIN asignaciones_docente a ON h.id_asignacion = a.id_asignacion
  INNER JOIN empleados e ON a.id_empleado = e.id_empleado
  INNER JOIN materias m ON a.id_materia = m.id_materia
  INNER JOIN grado_seccion gs ON a.id_grado_seccion = gs.id_grado_seccion
  INNER JOIN grados g ON gs.id_grado = g.id_grado
  INNER JOIN secciones s ON gs.id_seccion = s.id_seccion`;

export class HorarioRepositoryMySQL implements HorarioRepository {
  async crearHorario(horario: Horario): Promise<number> {
    const query = 'insert into horarios (id_asignacion, dia, hora_inicio, hora_fin) values (?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      horario.id_asignacion,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
    ]);
    return result.insertId;
  }
  async obtenerHorariosPorCiclo(idCiclo: number): Promise<Horario[]> {
    const query = `${SELECT_HORARIO} WHERE gs.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerHorarioPorId(id: number): Promise<Horario | null> {
    const query = `${SELECT_HORARIO} WHERE h.id_horario = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Horario;
  }
  async actualizarHorario(id: number, horario: Horario): Promise<void> {
    const query = 'update horarios set dia = ?, hora_inicio = ?, hora_fin = ? where id_horario = ?';
    await connector.query(query, [horario.dia, horario.hora_inicio, horario.hora_fin, id]);
  }
  async activarHorario(id: number): Promise<void> {
    const query = 'update horarios set estado = 1 where id_horario = ?';
    await connector.query(query, [id]);
  }
  async desactivarHorario(id: number): Promise<void> {
    const query = 'update horarios set estado = 0 where id_horario = ?';
    await connector.query(query, [id]);
  }
  async existeChoqueHorario(
    idEmpleado: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idCiclo: number,
    idHorarioExcluir?: number,
  ): Promise<ChoqueHorario | null> {
    let query = `SELECT h.dia, h.hora_inicio, h.hora_fin, m.nombre AS materia
      FROM horarios h
      INNER JOIN asignaciones_docente a ON h.id_asignacion = a.id_asignacion
      INNER JOIN materias m ON a.id_materia = m.id_materia
      INNER JOIN grado_seccion gs ON a.id_grado_seccion = gs.id_grado_seccion
      WHERE a.id_empleado = ? AND h.dia = ? AND h.estado = 1 AND gs.id_ciclo = ?
        AND ? < h.hora_fin AND ? > h.hora_inicio`;
    const params: any[] = [idEmpleado, dia, idCiclo, horaInicio, horaFin];
    if (idHorarioExcluir) {
      query += ' AND h.id_horario != ?';
      params.push(idHorarioExcluir);
    }
    query += ' LIMIT 1';
    const [rows]: any = await connector.query(query, params);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as ChoqueHorario;
  }
  async obtenerHorariosParaReporte(filtro: FiltroHorarioReporte): Promise<FilaHorarioReporte[]> {
    let query = `SELECT a.id_grado_seccion, g.nombre AS grado, s.nombre AS seccion,
      CONCAT(e.nombre, ' ', e.apellido) AS catedratico,
      m.nombre AS materia, h.dia, h.hora_inicio, h.hora_fin
      FROM horarios h
      INNER JOIN asignaciones_docente a ON h.id_asignacion = a.id_asignacion
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      INNER JOIN materias m ON a.id_materia = m.id_materia
      INNER JOIN grado_seccion gs ON a.id_grado_seccion = gs.id_grado_seccion
      INNER JOIN grados g ON gs.id_grado = g.id_grado
      INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
      WHERE gs.id_ciclo = ? AND h.estado = 1 AND a.estado = 1`;
    const params: any[] = [filtro.idCiclo];
    if (filtro.idEmpleado) {
      query += ' AND a.id_empleado = ?';
      params.push(filtro.idEmpleado);
    } else if (filtro.idGradoSeccion) {
      query += ' AND a.id_grado_seccion = ?';
      params.push(filtro.idGradoSeccion);
    } else if (filtro.idGrado) {
      query += ' AND gs.id_grado = ?';
      params.push(filtro.idGrado);
    }
    // El ENUM de h.dia se declaró en el orden Lunes..Viernes, así que ORDER BY h.dia
    // ya ordena cronológicamente sin necesitar FIELD().
    query += ' ORDER BY s.nombre, h.dia, h.hora_inicio';
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
