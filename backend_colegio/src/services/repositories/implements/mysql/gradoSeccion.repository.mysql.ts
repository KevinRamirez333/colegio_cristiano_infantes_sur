import { GradoSeccionRepository } from '../../gradoSeccion.repository';
import { GradoSeccion } from '../../domain/gradoSeccion';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface GradoSeccionParaBitacora {
  capacidad: number;
  estado: number;
  descripcion: string;
}

// Lee la sección de un grado, con el texto para la bitácora ("Grado Sección - Ciclo año"), y
// bloquea la fila hasta que termine la transacción. El bloqueo se hace sobre grado_seccion
// sola; los nombres se leen aparte para no bloquear también grados, secciones y ciclos.
async function leerGradoSeccionParaBitacora(conexion: PoolConnection, id: number): Promise<GradoSeccionParaBitacora> {
  const [filas]: any = await conexion.query(
    'select id_grado, id_seccion, id_ciclo, capacidad, estado from grado_seccion where id_grado_seccion = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Registro no encontrado');
  }
  return {
    capacidad: filas[0].capacidad,
    estado: filas[0].estado,
    descripcion: await describirGradoSeccion(conexion, filas[0].id_grado, filas[0].id_seccion, filas[0].id_ciclo),
  };
}

async function describirGradoSeccion(
  conexion: PoolConnection,
  idGrado: number,
  idSeccion: number,
  idCiclo: number,
): Promise<string> {
  const [filas]: any = await conexion.query(
    `select g.nombre as grado, s.nombre as seccion, c.anio
     from grados g, secciones s, ciclo_escolar c
     where g.id_grado = ? and s.id_seccion = ? and c.id_ciclo = ?`,
    [idGrado, idSeccion, idCiclo],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Grado, sección o ciclo no encontrado');
  }
  return `${filas[0].grado} ${filas[0].seccion} - Ciclo ${filas[0].anio}`;
}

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
  async crear(gradoSeccion: GradoSeccion, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into grado_seccion (id_grado, id_seccion, id_ciclo, capacidad) values (?, ?, ?, ?)',
        [gradoSeccion.id_grado, gradoSeccion.id_seccion, gradoSeccion.id_ciclo, gradoSeccion.capacidad],
      );
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.GRADO_SECCION,
        registro_id: id,
        descripcion_resumen: await describirGradoSeccion(
          conexion,
          gradoSeccion.id_grado,
          gradoSeccion.id_seccion,
          gradoSeccion.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.ASIGNACION_SECCIONES,
        accion: 'INSERT',
        datos_nuevos: { capacidad: gradoSeccion.capacidad },
      });
      return id;
    });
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
  async actualizarCapacidad(id: number, capacidad: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerGradoSeccionParaBitacora(conexion, id);
      // Si la capacidad es la misma no hay nada que guardar ni que registrar.
      if (Number(actual.capacidad) === capacidad) {
        return;
      }
      await conexion.query('update grado_seccion set capacidad = ? where id_grado_seccion = ?', [capacidad, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.GRADO_SECCION,
        registro_id: id,
        descripcion_resumen: actual.descripcion,
        proceso: PROCESOS_BITACORA.ASIGNACION_SECCIONES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { capacidad: Number(actual.capacidad) },
        datos_nuevos: { capacidad },
      });
    });
  }
  async activar(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivar(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const gradoSeccion = await leerGradoSeccionParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(gradoSeccion.estado) === activo) {
        return;
      }
      await conexion.query('update grado_seccion set estado = ? where id_grado_seccion = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.GRADO_SECCION,
        registro_id: id,
        descripcion_resumen: gradoSeccion.descripcion,
        proceso: PROCESOS_BITACORA.ASIGNACION_SECCIONES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
