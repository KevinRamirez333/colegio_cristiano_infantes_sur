import { AlumnoInscritoFila, InscripcionRepository, TrasladoInscripcion } from '../../inscripcion.repository';
import { Inscripcion } from '../../domain/inscripcion';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { ErrorConflicto } from '../../../../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface InscripcionParaBitacora {
  id_alumno: string;
  id_grado_seccion: number;
  estado: number;
}

// Lee la inscripción y bloquea su fila hasta que termine la transacción.
async function leerInscripcionParaBitacora(conexion: PoolConnection, id: number): Promise<InscripcionParaBitacora> {
  const [filas]: any = await conexion.query(
    'select id_alumno, id_grado_seccion, estado from inscripciones where id_inscripcion = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Inscripción no encontrada');
  }
  return filas[0] as InscripcionParaBitacora;
}

// Texto "Grado Sección" (ej. "primero básico A") y año del ciclo de una combinación grado-sección.
async function leerGradoSeccion(
  conexion: PoolConnection,
  idGradoSeccion: number,
): Promise<{ texto: string; anio: number }> {
  const [filas]: any = await conexion.query(
    `select g.nombre as grado, s.nombre as seccion, c.anio
     from grado_seccion gs
     inner join grados g on g.id_grado = gs.id_grado
     inner join secciones s on s.id_seccion = gs.id_seccion
     inner join ciclo_escolar c on c.id_ciclo = gs.id_ciclo
     where gs.id_grado_seccion = ?`,
    [idGradoSeccion],
  );
  if (filas.length === 0) {
    throw new Error('La sección elegida no existe');
  }
  return { texto: `${filas[0].grado} ${filas[0].seccion}`, anio: filas[0].anio };
}

// "Alumno - Grado Sección - Ciclo año" (mismo formato que otros módulos académicos).
async function describirInscripcion(
  conexion: PoolConnection,
  idAlumno: string,
  idGradoSeccion: number,
): Promise<string> {
  const [alumnos]: any = await conexion.query('select nombre, apellido from alumnos where id_alumno = ?', [idAlumno]);
  const alumno = alumnos.length > 0 ? `${alumnos[0].nombre} ${alumnos[0].apellido}` : idAlumno;
  const gradoSeccion = await leerGradoSeccion(conexion, idGradoSeccion);
  return `${alumno} - ${gradoSeccion.texto} - Ciclo ${gradoSeccion.anio}`;
}

// Cambia el estado de una inscripción y registra la bitácora, dentro de una transacción ya
// abierta. Lo usa este repositorio y también el de alumnos (al desactivar un alumno).
export async function cambiarEstadoInscripcionEnTransaccion(
  conexion: PoolConnection,
  id: number,
  activo: boolean,
  infoAutor: InfoAutorBitacora,
  motivo: string | null,
): Promise<void> {
  const inscripcion = await leerInscripcionParaBitacora(conexion, id);
  // Si ya está en ese estado no hay nada que cambiar ni que registrar.
  if (Boolean(inscripcion.estado) === activo) {
    return;
  }
  await conexion.query('update inscripciones set estado = ? where id_inscripcion = ?', [activo ? 1 : 0, id]);
  await registrarBitacoraEnTransaccion(conexion, {
    ...infoAutor,
    tabla_afectada: TABLAS_BITACORA.INSCRIPCIONES,
    registro_id: id,
    descripcion_resumen: await describirInscripcion(conexion, inscripcion.id_alumno, inscripcion.id_grado_seccion),
    proceso: PROCESOS_BITACORA.INSCRIPCIONES,
    accion: 'UPDATE',
    motivo,
    datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
    datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
  });
}

// Id de la inscripción del alumno en el ciclo activo con ese estado (null si no tiene).
async function buscarInscripcionEnCicloActivo(
  conexion: PoolConnection,
  idAlumno: string,
  activa: boolean,
): Promise<number | null> {
  const [filas]: any = await conexion.query(
    `select i.id_inscripcion
     from inscripciones i
     inner join grado_seccion gs on gs.id_grado_seccion = i.id_grado_seccion
     inner join ciclo_escolar c on c.id_ciclo = gs.id_ciclo and c.estado = 'activo'
     where i.id_alumno = ? and i.estado = ?
     limit 1`,
    [idAlumno, activa ? 1 : 0],
  );
  return filas.length > 0 ? filas[0].id_inscripcion : null;
}

// Al desactivar a un alumno se da de baja su inscripción activa del ciclo activo, con el mismo
// motivo. Los ciclos anteriores y los pagos de inscripción no se tocan.
export async function desactivarInscripcionDeAlumnoEnCicloActivo(
  conexion: PoolConnection,
  idAlumno: string,
  infoAutor: InfoAutorBitacora,
  motivo: string | null,
): Promise<void> {
  const idInscripcion = await buscarInscripcionEnCicloActivo(conexion, idAlumno, true);
  if (idInscripcion !== null) {
    await cambiarEstadoInscripcionEnTransaccion(conexion, idInscripcion, false, infoAutor, motivo);
  }
}

// true si el alumno tiene una inscripción inactiva en el ciclo activo (hay que activarla a mano
// desde Gestión de Inscripciones).
export async function tieneInscripcionInactivaEnCicloActivo(
  conexion: PoolConnection,
  idAlumno: string,
): Promise<boolean> {
  return (await buscarInscripcionEnCicloActivo(conexion, idAlumno, false)) !== null;
}

// Verifica que la sección tenga cupo. Bloquea la fila de grado_seccion hasta que termine la
// transacción, así dos inscripciones o traslados simultáneos a la última plaza no pasan los dos:
// el segundo espera, vuelve a contar y se encuentra la sección llena.
async function validarCupoDeSeccion(conexion: PoolConnection, idGradoSeccion: number): Promise<void> {
  const [secciones]: any = await conexion.query(
    `select gs.capacidad, s.nombre as seccion
     from grado_seccion gs
     inner join secciones s on s.id_seccion = gs.id_seccion
     where gs.id_grado_seccion = ? for update`,
    [idGradoSeccion],
  );
  if (secciones.length === 0) {
    throw new Error('La sección elegida no existe');
  }
  const [conteo]: any = await conexion.query(
    'select count(*) as inscritos from inscripciones where id_grado_seccion = ? and estado = 1',
    [idGradoSeccion],
  );
  if (Number(conteo[0].inscritos) >= Number(secciones[0].capacidad)) {
    throw new Error(
      `La sección ${secciones[0].seccion} ya alcanzó su capacidad máxima (${secciones[0].capacidad} alumnos)`,
    );
  }
}

const SELECT_INSCRIPCION = `SELECT
  i.id_inscripcion, i.id_alumno, i.id_grado_seccion, i.fecha_inscripcion,
  CASE WHEN i.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(a.nombre, ' ', a.apellido) AS alumno,
  gs.id_grado, g.nombre AS grado, n.nombre AS nivel, s.nombre AS seccion,
  gs.id_ciclo, c.descripcion AS ciclo, c.anio AS anio_ciclo
  FROM inscripciones i
  INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
  INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
  INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
  INNER JOIN grados g ON gs.id_grado = g.id_grado
  INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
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
    infoAutor: InfoAutorBitacora,
    motivoDeLaFecha: string | null,
  ): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [existentes]: any = await conexion.query(
        `SELECT i.id_inscripcion, i.id_grado_seccion FROM inscripciones i
         INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
         WHERE i.id_alumno = ? AND gs.id_ciclo = ? FOR UPDATE`,
        [idAlumno, idCiclo],
      );
      await validarCupoDeSeccion(conexion, idGradoSeccion);
      const descripcion = await describirInscripcion(conexion, idAlumno, idGradoSeccion);
      if (existentes.length > 0) {
        const idInscripcion = existentes[0].id_inscripcion as number;
        const idGradoSeccionAnterior = existentes[0].id_grado_seccion as number;
        await conexion.query(
          'update inscripciones set id_grado_seccion = ?, fecha_inscripcion = ?, estado = 1 where id_inscripcion = ?',
          [idGradoSeccion, fechaInscripcion, idInscripcion],
        );
        const datosAnteriores: Record<string, unknown> = { estado: 'inactivo' };
        const datosNuevos: Record<string, unknown> = { estado: 'activo', fecha_inscripcion: fechaInscripcion };
        // Solo se anota la sección si la reinscripción cayó en una distinta a la que tenía.
        if (idGradoSeccionAnterior !== idGradoSeccion) {
          datosAnteriores.grado_seccion = (await leerGradoSeccion(conexion, idGradoSeccionAnterior)).texto;
          datosNuevos.grado_seccion = (await leerGradoSeccion(conexion, idGradoSeccion)).texto;
        }
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.INSCRIPCIONES,
          registro_id: idInscripcion,
          descripcion_resumen: descripcion,
          proceso: PROCESOS_BITACORA.INSCRIPCIONES,
          accion: 'UPDATE',
          motivo: motivoDeLaFecha,
          datos_anteriores: datosAnteriores,
          datos_nuevos: datosNuevos,
        });
        return idInscripcion;
      }
      const [resultado]: any = await conexion.query(
        'insert into inscripciones (id_alumno, id_grado_seccion, fecha_inscripcion, estado) values (?, ?, ?, 1)',
        [idAlumno, idGradoSeccion, fechaInscripcion],
      );
      const idInscripcion = resultado.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.INSCRIPCIONES,
        registro_id: idInscripcion,
        descripcion_resumen: descripcion,
        proceso: PROCESOS_BITACORA.INSCRIPCIONES,
        accion: 'INSERT',
        motivo: motivoDeLaFecha,
        datos_nuevos: {
          grado_seccion: (await leerGradoSeccion(conexion, idGradoSeccion)).texto,
          fecha_inscripcion: fechaInscripcion,
        },
      });
      return idInscripcion;
    });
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
  // Todas las inscripciones de la sección, activas primero; el estado permite separarlas en pantalla.
  async obtenerInscripcionesDeGradoSeccion(idGradoSeccion: number): Promise<Inscripcion[]> {
    const query = `${SELECT_INSCRIPCION} WHERE i.id_grado_seccion = ?
      ORDER BY i.estado DESC, a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [idGradoSeccion]);
    return rows;
  }
  async activarInscripcion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarInscripcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion((conexion) => cambiarEstadoInscripcionEnTransaccion(conexion, id, activo, infoAutor, motivo));
  }
  // El traslado es una sola operación: guarda el historial (traslados_inscripcion, que es lo que
  // muestra la pantalla), cambia la sección de la inscripción y registra la bitácora con el
  // motivo, todo en la misma transacción.
  async trasladarInscripcion(
    id: number,
    idGradoSeccionDestino: number,
    motivo: string,
    fechaTraslado: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const inscripcion = await leerInscripcionParaBitacora(conexion, id);
      const idGradoSeccionOrigen = inscripcion.id_grado_seccion;
      if (idGradoSeccionOrigen === idGradoSeccionDestino) {
        throw new ErrorConflicto('El alumno ya está en esa sección');
      }
      await validarCupoDeSeccion(conexion, idGradoSeccionDestino);
      await conexion.query('update inscripciones set id_grado_seccion = ? where id_inscripcion = ?', [
        idGradoSeccionDestino,
        id,
      ]);
      await conexion.query(
        `insert into traslados_inscripcion
          (id_inscripcion, id_grado_seccion_origen, id_grado_seccion_destino, observacion, fecha_traslado)
          values (?, ?, ?, ?, ?)`,
        [id, idGradoSeccionOrigen, idGradoSeccionDestino, motivo, fechaTraslado],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.INSCRIPCIONES,
        registro_id: id,
        descripcion_resumen: await describirInscripcion(conexion, inscripcion.id_alumno, idGradoSeccionDestino),
        proceso: PROCESOS_BITACORA.INSCRIPCIONES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { grado_seccion: (await leerGradoSeccion(conexion, idGradoSeccionOrigen)).texto },
        datos_nuevos: {
          grado_seccion: (await leerGradoSeccion(conexion, idGradoSeccionDestino)).texto,
          fecha_traslado: fechaTraslado,
        },
      });
    });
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
