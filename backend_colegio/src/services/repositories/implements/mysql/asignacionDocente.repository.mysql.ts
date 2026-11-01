import {
  AsignacionActivaDeClase,
  AsignacionDocenteRepository,
} from '../../asignacionDocente.repository';
import { AsignacionDocente } from '../../domain/asignacionDocente';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface AsignacionParaBitacora {
  id_empleado: number;
  id_materia: number;
  id_grado_seccion: number;
  estado: number;
}

// Textos legibles de una asignación (catedrático, materia, "Grado Sección") para la bitácora.
interface TextosAsignacion {
  catedratico: string;
  materia: string;
  grado_seccion: string;
}

// Lee la asignación y bloquea su fila hasta que termine la transacción.
async function leerAsignacionParaBitacora(conexion: PoolConnection, id: number): Promise<AsignacionParaBitacora> {
  const [filas]: any = await conexion.query(
    'select id_empleado, id_materia, id_grado_seccion, estado from asignaciones_docente where id_asignacion = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Asignación no encontrada');
  }
  return filas[0] as AsignacionParaBitacora;
}

async function leerTextosAsignacion(
  conexion: PoolConnection,
  idEmpleado: number,
  idMateria: number,
  idGradoSeccion: number,
): Promise<TextosAsignacion> {
  const [filas]: any = await conexion.query(
    `select concat(e.nombre, ' ', e.apellido) as catedratico, m.nombre as materia,
       concat(g.nombre, ' ', s.nombre) as grado_seccion
     from empleados e, materias m, grado_seccion gs
     inner join grados g on g.id_grado = gs.id_grado
     inner join secciones s on s.id_seccion = gs.id_seccion
     where e.id_empleado = ? and m.id_materia = ? and gs.id_grado_seccion = ?`,
    [idEmpleado, idMateria, idGradoSeccion],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Catedrático, materia o sección no encontrado');
  }
  return filas[0] as TextosAsignacion;
}

// "Catedrático - Materia - Grado Sección"
function describirAsignacion(textos: TextosAsignacion): string {
  return `${textos.catedratico} - ${textos.materia} - ${textos.grado_seccion}`;
}

// Crea la asignación, o reactiva la que ya existía para ese catedrático, materia y sección
// (UNIQUE id_empleado + id_materia + id_grado_seccion). Si ya estaba activa no hace nada ni
// registra nada. Debe llamarse dentro de una transacción.
async function crearAsignacionEnTransaccion(
  conexion: PoolConnection,
  asignacion: AsignacionDocente,
  infoAutor: InfoAutorBitacora,
): Promise<number> {
  const [existentes]: any = await conexion.query(
    `select id_asignacion, estado from asignaciones_docente
     where id_empleado = ? and id_materia = ? and id_grado_seccion = ? for update`,
    [asignacion.id_empleado, asignacion.id_materia, asignacion.id_grado_seccion],
  );
  const textos = await leerTextosAsignacion(
    conexion,
    asignacion.id_empleado,
    asignacion.id_materia,
    asignacion.id_grado_seccion,
  );
  if (existentes.length > 0) {
    const idExistente = existentes[0].id_asignacion as number;
    if (Boolean(existentes[0].estado)) {
      return idExistente;
    }
    await conexion.query('update asignaciones_docente set estado = 1 where id_asignacion = ?', [idExistente]);
    await registrarBitacoraEnTransaccion(conexion, {
      ...infoAutor,
      tabla_afectada: TABLAS_BITACORA.ASIGNACIONES_DOCENTE,
      registro_id: idExistente,
      descripcion_resumen: describirAsignacion(textos),
      proceso: PROCESOS_BITACORA.ASIGNACIONES_DOCENTE,
      accion: 'UPDATE',
      datos_anteriores: { estado: 'inactivo' },
      datos_nuevos: { estado: 'activo' },
    });
    return idExistente;
  }
  const [resultado]: any = await conexion.query(
    'insert into asignaciones_docente (id_empleado, id_materia, id_grado_seccion) values (?, ?, ?)',
    [asignacion.id_empleado, asignacion.id_materia, asignacion.id_grado_seccion],
  );
  const id = resultado.insertId as number;
  await registrarBitacoraEnTransaccion(conexion, {
    ...infoAutor,
    tabla_afectada: TABLAS_BITACORA.ASIGNACIONES_DOCENTE,
    registro_id: id,
    descripcion_resumen: describirAsignacion(textos),
    proceso: PROCESOS_BITACORA.ASIGNACIONES_DOCENTE,
    accion: 'INSERT',
    datos_nuevos: { ...textos },
  });
  return id;
}

// Desactiva los horarios activos de la asignación, cada uno con su propia entrada en la bitácora
// (mismo motivo que la desactivación de la asignación). Usa la transacción ya abierta.
async function desactivarHorariosDeAsignacion(
  conexion: PoolConnection,
  idAsignacion: number,
  descripcion: string,
  infoAutor: InfoAutorBitacora,
  motivo: string | null,
): Promise<void> {
  const [horarios]: any = await conexion.query(
    'select id_horario from horarios where id_asignacion = ? and estado = 1 for update',
    [idAsignacion],
  );
  for (const horario of horarios) {
    await conexion.query('update horarios set estado = 0 where id_horario = ?', [horario.id_horario]);
    await registrarBitacoraEnTransaccion(conexion, {
      ...infoAutor,
      tabla_afectada: TABLAS_BITACORA.HORARIOS,
      registro_id: horario.id_horario,
      descripcion_resumen: descripcion,
      proceso: PROCESOS_BITACORA.HORARIOS,
      accion: 'UPDATE',
      motivo,
      datos_anteriores: { estado: 'activo' },
      datos_nuevos: { estado: 'inactivo' },
    });
  }
}

const SELECT_ASIGNACION = `SELECT
  a.id_asignacion, a.id_empleado,
  CONCAT(e.nombre, ' ', e.apellido) AS catedratico,
  a.id_materia, m.nombre AS materia,
  a.id_grado_seccion, gs.id_grado, g.nombre AS grado, n.nombre AS nivel,
  gs.id_seccion, s.nombre AS seccion,
  gs.id_ciclo,
  CASE WHEN a.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
  FROM asignaciones_docente a
  INNER JOIN empleados e ON a.id_empleado = e.id_empleado
  INNER JOIN materias m ON a.id_materia = m.id_materia
  INNER JOIN grado_seccion gs ON a.id_grado_seccion = gs.id_grado_seccion
  INNER JOIN grados g ON gs.id_grado = g.id_grado
  INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
  INNER JOIN secciones s ON gs.id_seccion = s.id_seccion`;

export class AsignacionDocenteRepositoryMySQL implements AsignacionDocenteRepository {
  async crearAsignacion(asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion((conexion) => crearAsignacionEnTransaccion(conexion, asignacion, infoAutor));
  }
  // Crea varias asignaciones en una sola transacción (asignaciones masivas): o se crean todas o
  // ninguna. Cada una deja su propia entrada en la bitácora.
  async crearAsignaciones(asignaciones: AsignacionDocente[], infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      for (const asignacion of asignaciones) {
        await crearAsignacionEnTransaccion(conexion, asignacion, infoAutor);
      }
    });
  }
  async obtenerAsignacionesPorCiclo(idCiclo: number): Promise<AsignacionDocente[]> {
    const query = `${SELECT_ASIGNACION} WHERE gs.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerAsignacionesDeEmpleado(idEmpleado: number, idCiclo: number): Promise<AsignacionDocente[]> {
    const query = `${SELECT_ASIGNACION} WHERE a.id_empleado = ? AND gs.id_ciclo = ?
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
    idGradoSeccion: number,
  ): Promise<AsignacionActivaDeClase | null> {
    const query = `SELECT a.id_asignacion, a.id_empleado, CONCAT(e.nombre, ' ', e.apellido) AS catedratico
      FROM asignaciones_docente a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.id_materia = ? AND a.id_grado_seccion = ? AND a.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idMateria, idGradoSeccion]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as AsignacionActivaDeClase;
  }
  async actualizarAsignacion(id: number, asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerAsignacionParaBitacora(conexion, id);
      const textosAnteriores = await leerTextosAsignacion(
        conexion,
        actual.id_empleado,
        actual.id_materia,
        actual.id_grado_seccion,
      );
      const textosNuevos = await leerTextosAsignacion(
        conexion,
        asignacion.id_empleado,
        asignacion.id_materia,
        asignacion.id_grado_seccion,
      );
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { ...textosAnteriores },
        { ...textosNuevos },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query(
        `update asignaciones_docente
         set id_empleado = ?, id_materia = ?, id_grado_seccion = ?
         where id_asignacion = ?`,
        [asignacion.id_empleado, asignacion.id_materia, asignacion.id_grado_seccion, id],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ASIGNACIONES_DOCENTE,
        registro_id: id,
        descripcion_resumen: describirAsignacion(textosAnteriores),
        proceso: PROCESOS_BITACORA.ASIGNACIONES_DOCENTE,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarAsignacion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarAsignacion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const asignacion = await leerAsignacionParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(asignacion.estado) === activo) {
        return;
      }
      const textos = await leerTextosAsignacion(
        conexion,
        asignacion.id_empleado,
        asignacion.id_materia,
        asignacion.id_grado_seccion,
      );
      await conexion.query('update asignaciones_docente set estado = ? where id_asignacion = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ASIGNACIONES_DOCENTE,
        registro_id: id,
        descripcion_resumen: describirAsignacion(textos),
        proceso: PROCESOS_BITACORA.ASIGNACIONES_DOCENTE,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
      // Desactivar en cascada: un horario de una asignación inactiva no tiene sentido y seguiría
      // apareciendo como activo. Al activar NO se reactivan: no se sabe cuáles se desactivaron
      // por la cascada ni si chocarían con horarios creados mientras tanto.
      if (!activo) {
        await desactivarHorariosDeAsignacion(conexion, id, describirAsignacion(textos), infoAutor, motivo);
      }
    });
  }
}
