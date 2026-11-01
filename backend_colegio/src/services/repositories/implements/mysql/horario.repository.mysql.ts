import { ChoqueHorario, FiltroHorarioReporte, FilaHorarioReporte, HorarioRepository } from '../../horario.repository';
import { Horario } from '../../domain/horario';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface HorarioParaBitacora {
  id_asignacion: number;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  estado: number;
}

// Lee el horario con las horas ya formateadas "HH:MM" (así no hay cambios falsos al compararlas
// con lo que envía el formulario) y bloquea su fila hasta que termine la transacción.
async function leerHorarioParaBitacora(conexion: PoolConnection, id: number): Promise<HorarioParaBitacora> {
  const [filas]: any = await conexion.query(
    `select id_asignacion, dia, TIME_FORMAT(hora_inicio, '%H:%i') as hora_inicio,
       TIME_FORMAT(hora_fin, '%H:%i') as hora_fin, estado
     from horarios where id_horario = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Horario no encontrado');
  }
  return filas[0] as HorarioParaBitacora;
}

// "Catedrático - Materia - Grado Sección (Nivel)" de la asignación a la que pertenece el horario.
async function describirHorario(conexion: PoolConnection, idAsignacion: number): Promise<string> {
  const [filas]: any = await conexion.query(
    `select concat(e.nombre, ' ', e.apellido) as catedratico, m.nombre as materia,
       g.nombre as grado, n.nombre as nivel, s.nombre as seccion
     from asignaciones_docente a
     inner join empleados e on e.id_empleado = a.id_empleado
     inner join materias m on m.id_materia = a.id_materia
     inner join grado_seccion gs on gs.id_grado_seccion = a.id_grado_seccion
     inner join grados g on g.id_grado = gs.id_grado
     inner join nivel_educativo n on n.id_nivel = g.id_nivel
     inner join secciones s on s.id_seccion = gs.id_seccion
     where a.id_asignacion = ?`,
    [idAsignacion],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Asignación no encontrada');
  }
  const fila = filas[0];
  return `${fila.catedratico} - ${fila.materia} - ${fila.grado} ${fila.seccion} (${fila.nivel})`;
}

// Las horas llegan como "HH:MM" o "HH:MM:SS"; se normalizan a "HH:MM" para comparar y guardar.
function normalizarHora(hora: string): string {
  return hora.slice(0, 5);
}

const SELECT_HORARIO = `SELECT
  h.id_horario, h.id_asignacion,
  CONCAT(e.nombre, ' ', e.apellido) AS catedratico,
  m.nombre AS materia, g.nombre AS grado, n.nombre AS nivel, s.nombre AS seccion,
  h.dia, h.hora_inicio, h.hora_fin,
  CASE WHEN h.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
  FROM horarios h
  INNER JOIN asignaciones_docente a ON h.id_asignacion = a.id_asignacion
  INNER JOIN empleados e ON a.id_empleado = e.id_empleado
  INNER JOIN materias m ON a.id_materia = m.id_materia
  INNER JOIN grado_seccion gs ON a.id_grado_seccion = gs.id_grado_seccion
  INNER JOIN grados g ON gs.id_grado = g.id_grado
  INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
  INNER JOIN secciones s ON gs.id_seccion = s.id_seccion`;

export class HorarioRepositoryMySQL implements HorarioRepository {
  async crearHorario(horario: Horario, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into horarios (id_asignacion, dia, hora_inicio, hora_fin) values (?, ?, ?, ?)',
        [horario.id_asignacion, horario.dia, horario.hora_inicio, horario.hora_fin],
      );
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.HORARIOS,
        registro_id: id,
        descripcion_resumen: await describirHorario(conexion, horario.id_asignacion),
        proceso: PROCESOS_BITACORA.HORARIOS,
        accion: 'INSERT',
        datos_nuevos: {
          dia: horario.dia,
          hora_inicio: normalizarHora(horario.hora_inicio),
          hora_fin: normalizarHora(horario.hora_fin),
        },
      });
      return id;
    });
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
  async actualizarHorario(id: number, horario: Horario, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerHorarioParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { dia: actual.dia, hora_inicio: actual.hora_inicio, hora_fin: actual.hora_fin },
        {
          dia: horario.dia,
          hora_inicio: normalizarHora(horario.hora_inicio),
          hora_fin: normalizarHora(horario.hora_fin),
        },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update horarios set dia = ?, hora_inicio = ?, hora_fin = ? where id_horario = ?', [
        horario.dia,
        horario.hora_inicio,
        horario.hora_fin,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.HORARIOS,
        registro_id: id,
        descripcion_resumen: await describirHorario(conexion, actual.id_asignacion),
        proceso: PROCESOS_BITACORA.HORARIOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarHorario(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarHorario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const horario = await leerHorarioParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(horario.estado) === activo) {
        return;
      }
      await conexion.query('update horarios set estado = ? where id_horario = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.HORARIOS,
        registro_id: id,
        descripcion_resumen: await describirHorario(conexion, horario.id_asignacion),
        proceso: PROCESOS_BITACORA.HORARIOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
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
  async existeChoqueDeSeccion(
    idGradoSeccion: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idHorarioExcluir?: number,
  ): Promise<ChoqueHorario | null> {
    let query = `SELECT h.dia, h.hora_inicio, h.hora_fin, m.nombre AS materia
      FROM horarios h
      INNER JOIN asignaciones_docente a ON h.id_asignacion = a.id_asignacion
      INNER JOIN materias m ON a.id_materia = m.id_materia
      WHERE a.id_grado_seccion = ? AND h.dia = ? AND h.estado = 1 AND a.estado = 1
        AND ? < h.hora_fin AND ? > h.hora_inicio`;
    const params: any[] = [idGradoSeccion, dia, horaInicio, horaFin];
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
