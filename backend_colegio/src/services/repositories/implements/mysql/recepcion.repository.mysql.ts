import type { PoolConnection } from 'mysql2/promise';
import { FilaTurnoRecepcionReporte, RecepcionRepository } from '../../recepcion.repository';
import { RecepcionSemanal } from '../../domain/recepcionSemanal';
import { DetalleRecepcion } from '../../domain/detalleRecepcion';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorConflicto } from '../../../../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

// Datos de la semana con las fechas ya formateadas, para describirla en la bitácora y comparar
// sin generar cambios falsos. Bloquea la fila hasta que termine la transacción.
async function leerSemanaParaBitacora(conexion: PoolConnection, id: number): Promise<Record<string, any>> {
  const [filas]: any = await conexion.query(
    `select rs.id_ciclo, rs.estado, ce.anio,
       DATE_FORMAT(rs.semana_inicio, '%Y-%m-%d') as semana_inicio,
       DATE_FORMAT(rs.semana_fin, '%Y-%m-%d') as semana_fin,
       DATE_FORMAT(rs.semana_inicio, '%d/%m/%Y') as inicio_legible,
       DATE_FORMAT(rs.semana_fin, '%d/%m/%Y') as fin_legible
     from recepcion_semanal rs
     inner join ciclo_escolar ce on ce.id_ciclo = rs.id_ciclo
     where rs.id_recepcion = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
  }
  return filas[0];
}

function describirSemana(inicioLegible: string, finLegible: string): string {
  return `Recepción del ${inicioLegible} al ${finLegible}`;
}

// Texto de la bitácora de un catedrático dentro de una semana: "Juan Pérez - Recepción del ...".
async function describirCatedraticoEnSemana(
  conexion: PoolConnection,
  idRecepcion: number,
  idEmpleado: number,
): Promise<string> {
  const [semanas]: any = await conexion.query(
    `select DATE_FORMAT(semana_inicio, '%d/%m/%Y') as inicio_legible,
       DATE_FORMAT(semana_fin, '%d/%m/%Y') as fin_legible
     from recepcion_semanal where id_recepcion = ?`,
    [idRecepcion],
  );
  const [empleados]: any = await conexion.query('select nombre, apellido from empleados where id_empleado = ?', [
    idEmpleado,
  ]);
  return `${empleados[0].nombre} ${empleados[0].apellido} - ${describirSemana(
    semanas[0].inicio_legible,
    semanas[0].fin_legible,
  )}`;
}

export class RecepcionRepositoryMySQL implements RecepcionRepository {
  async crearRecepcion(recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into recepcion_semanal (id_ciclo, semana_inicio, semana_fin) values (?, ?, ?)',
        [recepcion.id_ciclo, recepcion.semana_inicio, recepcion.semana_fin],
      );
      const id = result.insertId as number;
      const semana = await leerSemanaParaBitacora(conexion, id);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_SEMANAL,
        registro_id: id,
        descripcion_resumen: describirSemana(semana.inicio_legible, semana.fin_legible),
        proceso: PROCESOS_BITACORA.RECEPCION,
        accion: 'INSERT',
        datos_nuevos: {
          ciclo: Number(semana.anio),
          semana_inicio: semana.semana_inicio,
          semana_fin: semana.semana_fin,
        },
      });
      return id;
    });
  }
  // Sincroniza a 'finalizado' las semanas activas cuya semana_fin ya pasó,
  // comparando contra CURDATE() del propio servidor de BD (no la fecha del
  // navegador de quien consulta). Se corre antes de cada SELECT en vez de con
  // un cron, mismo criterio que suspension.repository.mysql.ts. El WHERE usa
  // idx_recep_estado_fecha, así que si no hay nada vencido esto es una
  // búsqueda indexada, no un recorrido de toda la tabla.
  private async sincronizarFinalizadas(): Promise<void> {
    const query = `UPDATE recepcion_semanal SET estado = 'finalizado' WHERE estado = 'activo' AND semana_fin < CURDATE()`;
    await connector.query(query);
  }
  async obtenerRecepcionesPorCiclo(idCiclo: number): Promise<RecepcionSemanal[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT rs.id_recepcion, rs.id_ciclo, rs.semana_inicio, rs.semana_fin, rs.estado,
      CAST(ce.anio AS CHAR) AS ciclo
      FROM recepcion_semanal rs
      INNER JOIN ciclo_escolar ce ON rs.id_ciclo = ce.id_ciclo
      WHERE rs.id_ciclo = ?
      ORDER BY rs.semana_inicio DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null> {
    await this.sincronizarFinalizadas();
    const query = `SELECT rs.id_recepcion, rs.id_ciclo, rs.semana_inicio, rs.semana_fin, rs.estado,
      CAST(ce.anio AS CHAR) AS ciclo
      FROM recepcion_semanal rs
      INNER JOIN ciclo_escolar ce ON rs.id_ciclo = ce.id_ciclo
      WHERE rs.id_recepcion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RecepcionSemanal;
  }
  async actualizarRecepcion(id: number, recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerSemanaParaBitacora(conexion, id);
      const [ciclos]: any = await conexion.query('select anio from ciclo_escolar where id_ciclo = ?', [
        recepcion.id_ciclo,
      ]);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        {
          ciclo: Number(actual.anio),
          semana_inicio: actual.semana_inicio,
          semana_fin: actual.semana_fin,
        },
        {
          ciclo: Number(ciclos[0].anio),
          semana_inicio: String(recepcion.semana_inicio).slice(0, 10),
          semana_fin: String(recepcion.semana_fin).slice(0, 10),
        },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query(
        'update recepcion_semanal set id_ciclo = ?, semana_inicio = ?, semana_fin = ? where id_recepcion = ?',
        [recepcion.id_ciclo, recepcion.semana_inicio, recepcion.semana_fin, id],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_SEMANAL,
        registro_id: id,
        descripcion_resumen: describirSemana(actual.inicio_legible, actual.fin_legible),
        proceso: PROCESOS_BITACORA.RECEPCION,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  // El paso automático a 'finalizado' (sincronizarFinalizadas) no se registra en la bitácora: lo
  // provoca el calendario, no una persona.
  async anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const semana = await leerSemanaParaBitacora(conexion, id);
      if (semana.estado === 'anulado') {
        throw new ErrorConflicto('La semana de recepción ya está anulada');
      }
      if (semana.estado === 'finalizado') {
        throw new ErrorConflicto('No se puede anular una semana de recepción finalizada');
      }
      await conexion.query(`update recepcion_semanal set estado = 'anulado' where id_recepcion = ?`, [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_SEMANAL,
        registro_id: id,
        descripcion_resumen: describirSemana(semana.inicio_legible, semana.fin_legible),
        proceso: PROCESOS_BITACORA.RECEPCION,
        accion: 'ANULACION',
        motivo,
        datos_anteriores: { estado: semana.estado },
        datos_nuevos: { estado: 'anulado' },
      });
    });
  }
  async obtenerHistorialAnulacion(idRecepcion: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.RECEPCION_SEMANAL, idRecepcion);
  }
  async obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]> {
    const query = `SELECT dr.id_detalle, dr.id_recepcion, dr.id_empleado, dr.turno,
      CASE WHEN dr.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      e.nombre AS nombreCatedratico, e.apellido AS apellidoCatedratico
      FROM detalle_recepcion dr
      INNER JOIN catedraticos c ON dr.id_empleado = c.id_empleado
      INNER JOIN empleados e ON c.id_empleado = e.id_empleado
      WHERE dr.id_recepcion = ?`;
    const [rows]: any = await connector.query(query, [idRecepcion]);
    return rows;
  }
  // Asignar es un INSERT la primera vez y un UPDATE si el vínculo ya existía (se reactiva y/o se
  // cambia el turno). Si ya estaba activo con el mismo turno no cambia nada y no se registra.
  async asignarCatedraticoARecepcion(
    idRecepcion: number,
    idEmpleado: number,
    turno: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado, turno from detalle_recepcion where id_recepcion = ? and id_empleado = ? for update',
        [idRecepcion, idEmpleado],
      );
      const vinculoExistente = vinculos.length > 0;

      let datosAnteriores: Record<string, unknown> | null = null;
      let datosNuevos: Record<string, unknown> = { estado: 'activo', turno };
      if (vinculoExistente) {
        const cambios = calcularCambios(
          { estado: vinculos[0].estado ? 'activo' : 'inactivo', turno: vinculos[0].turno },
          { estado: 'activo', turno },
        );
        if (!cambios.huboCambios) {
          return;
        }
        datosAnteriores = cambios.datosAnteriores;
        datosNuevos = cambios.datosNuevos;
      }

      await conexion.query(
        `insert into detalle_recepcion (id_recepcion, id_empleado, turno) values (?, ?, ?)
         on duplicate key update estado = 1, turno = VALUES(turno)`,
        [idRecepcion, idEmpleado, turno],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.DETALLE_RECEPCION,
        registro_id: `${idRecepcion}-${idEmpleado}`,
        descripcion_resumen: await describirCatedraticoEnSemana(conexion, idRecepcion, idEmpleado),
        proceso: PROCESOS_BITACORA.RECEPCION,
        accion: vinculoExistente ? 'UPDATE' : 'INSERT',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async desvincularCatedraticoDeRecepcion(
    idRecepcion: number,
    idEmpleado: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from detalle_recepcion where id_recepcion = ? and id_empleado = ? for update',
        [idRecepcion, idEmpleado],
      );
      if (vinculos.length === 0 || !vinculos[0].estado) {
        return;
      }
      await conexion.query('update detalle_recepcion set estado = 0 where id_recepcion = ? and id_empleado = ?', [
        idRecepcion,
        idEmpleado,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.DETALLE_RECEPCION,
        registro_id: `${idRecepcion}-${idEmpleado}`,
        descripcion_resumen: await describirCatedraticoEnSemana(conexion, idRecepcion, idEmpleado),
        proceso: PROCESOS_BITACORA.RECEPCION,
        accion: 'UPDATE',
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
    });
  }
  async obtenerTurnosParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaTurnoRecepcionReporte[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT rs.id_recepcion, rs.semana_inicio, rs.semana_fin, e.nombre, e.apellido, dr.turno
      FROM recepcion_semanal rs
      INNER JOIN detalle_recepcion dr ON dr.id_recepcion = rs.id_recepcion AND dr.estado = 1
      INNER JOIN catedraticos c ON dr.id_empleado = c.id_empleado
      INNER JOIN empleados e ON c.id_empleado = e.id_empleado
      WHERE rs.estado IN ('activo', 'finalizado') AND rs.semana_inicio <= ? AND rs.semana_fin >= ?
      ORDER BY rs.semana_inicio, e.apellido, e.nombre`;
    const [rows]: any = await connector.query(query, [fechaFin, fechaInicio]);
    return rows;
  }
}
