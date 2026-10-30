import { FilaSuspensionParaReporte, SuspensionRepository } from '../../suspension.repository';
import { Suspension } from '../../domain/suspension';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

interface SuspensionParaBitacora {
  id_alumno: string;
  motivo: string;
  fecha_inicio: string;
  fecha_fin: string;
  observaciones: string | null;
  estado: 'activa' | 'anulada' | 'finalizada';
}

// Lee la suspensión con las fechas ya formateadas (así no hay cambios falsos al compararlas con
// lo que envía el formulario) y bloquea su fila hasta que termine la transacción.
async function leerSuspensionParaBitacora(conexion: PoolConnection, id: number): Promise<SuspensionParaBitacora> {
  const [filas]: any = await conexion.query(
    `select id_alumno, motivo, DATE_FORMAT(fecha_inicio, '%Y-%m-%d') as fecha_inicio,
       DATE_FORMAT(fecha_fin, '%Y-%m-%d') as fecha_fin, observaciones, estado
     from suspensiones where id_suspension = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new Error('Suspensión no encontrada');
  }
  return filas[0] as SuspensionParaBitacora;
}

// "Alumno - desde a hasta" (el motivo de la suspensión ya va en los datos).
async function describirSuspension(
  conexion: PoolConnection,
  idAlumno: string,
  fechaInicio: string,
  fechaFin: string,
): Promise<string> {
  const [alumnos]: any = await conexion.query('select nombre, apellido from alumnos where id_alumno = ?', [idAlumno]);
  const alumno = alumnos.length > 0 ? `${alumnos[0].nombre} ${alumnos[0].apellido}` : idAlumno;
  return `${alumno} - Suspensión del ${fechaInicio} al ${fechaFin}`;
}

export class SuspensionRepositoryMySQL implements SuspensionRepository {
  async crearSuspension(suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into suspensiones (id_alumno, id_ciclo, motivo, fecha_inicio, fecha_fin, observaciones) values (?, ?, ?, ?, ?, ?)',
        [
          suspension.id_alumno,
          suspension.id_ciclo,
          suspension.motivo,
          suspension.fecha_inicio,
          suspension.fecha_fin,
          suspension.observaciones,
        ],
      );
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SUSPENSIONES,
        registro_id: id,
        descripcion_resumen: await describirSuspension(
          conexion,
          suspension.id_alumno,
          suspension.fecha_inicio,
          suspension.fecha_fin,
        ),
        proceso: PROCESOS_BITACORA.SUSPENSIONES,
        accion: 'INSERT',
        datos_nuevos: {
          motivo: suspension.motivo,
          fecha_inicio: suspension.fecha_inicio,
          fecha_fin: suspension.fecha_fin,
          observaciones: suspension.observaciones ?? null,
        },
      });
      return id;
    });
  }
  // Sincroniza a 'finalizada' las suspensiones activas cuya fecha_fin ya pasó,
  // comparando contra CURDATE() del propio servidor de BD (no la fecha del
  // navegador de quien consulta). Se corre antes de cada SELECT en vez de con
  // un cron: así el dato siempre queda correcto sin depender de que exista un
  // proceso programado corriendo en el servicio de backend en la nube. El
  // WHERE usa idx_susp_estado_fecha, así que si no hay nada vencido esto es
  // una búsqueda indexada, no un recorrido de toda la tabla.
  private async sincronizarFinalizadas(): Promise<void> {
    const query = `UPDATE suspensiones SET estado = 'finalizada' WHERE estado = 'activa' AND fecha_fin < CURDATE()`;
    await connector.query(query);
  }
  async obtenerSuspensionesPorCiclo(idCiclo: number): Promise<Suspension[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT s.id_suspension, s.id_alumno, s.id_ciclo, s.motivo, s.fecha_inicio, s.fecha_fin, s.observaciones, s.estado,
      a.nombre, a.apellido
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno
      WHERE s.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerSuspensionPorId(id: number): Promise<Suspension | null> {
    await this.sincronizarFinalizadas();
    const query = `SELECT s.id_suspension, s.id_alumno, s.id_ciclo, s.motivo, s.fecha_inicio, s.fecha_fin, s.observaciones, s.estado,
      a.nombre, a.apellido
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno
      WHERE s.id_suspension = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Suspension;
  }
  async editarSuspension(id: number, suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerSuspensionParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        {
          motivo: actual.motivo,
          fecha_inicio: actual.fecha_inicio,
          fecha_fin: actual.fecha_fin,
          observaciones: actual.observaciones,
        },
        {
          motivo: suspension.motivo,
          fecha_inicio: suspension.fecha_inicio,
          fecha_fin: suspension.fecha_fin,
          observaciones: suspension.observaciones ?? null,
        },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query(
        'update suspensiones set motivo = ?, fecha_inicio = ?, fecha_fin = ?, observaciones = ? where id_suspension = ?',
        [suspension.motivo, suspension.fecha_inicio, suspension.fecha_fin, suspension.observaciones, id],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SUSPENSIONES,
        registro_id: id,
        descripcion_resumen: await describirSuspension(
          conexion,
          actual.id_alumno,
          suspension.fecha_inicio,
          suspension.fecha_fin,
        ),
        proceso: PROCESOS_BITACORA.SUSPENSIONES,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  // Reactivar una suspensión anulada no pide motivo (acción de bajo riesgo).
  async activarSuspension(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const suspension = await leerSuspensionParaBitacora(conexion, id);
      // Si ya está activa no hay nada que cambiar ni que registrar.
      if (suspension.estado === 'activa') {
        return;
      }
      await conexion.query(`update suspensiones set estado = 'activa' where id_suspension = ?`, [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SUSPENSIONES,
        registro_id: id,
        descripcion_resumen: await describirSuspension(
          conexion,
          suspension.id_alumno,
          suspension.fecha_inicio,
          suspension.fecha_fin,
        ),
        proceso: PROCESOS_BITACORA.SUSPENSIONES,
        accion: 'UPDATE',
        datos_anteriores: { estado: suspension.estado },
        datos_nuevos: { estado: 'activa' },
      });
    });
  }
  async anularSuspension(id: number, infoAutor: InfoAutorBitacora, motivoAnulacion: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const suspension = await leerSuspensionParaBitacora(conexion, id);
      // Si ya está anulada no hay nada que cambiar ni que registrar.
      if (suspension.estado === 'anulada') {
        return;
      }
      await conexion.query(`update suspensiones set estado = 'anulada' where id_suspension = ?`, [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SUSPENSIONES,
        registro_id: id,
        descripcion_resumen: await describirSuspension(
          conexion,
          suspension.id_alumno,
          suspension.fecha_inicio,
          suspension.fecha_fin,
        ),
        proceso: PROCESOS_BITACORA.SUSPENSIONES,
        accion: 'ANULACION',
        motivo: motivoAnulacion,
        datos_anteriores: { estado: suspension.estado },
        datos_nuevos: { estado: 'anulada' },
      });
    });
  }
  // "Por periodo" trae las suspensiones VIGENTES en el rango, no solo las creadas
  // dentro de él: una suspensión que inició antes del rango pero sigue activa
  // durante el rango también debe salir en el reporte (condición de traslape).
  async obtenerSuspensionesParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaSuspensionParaReporte[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT CONCAT(a.nombre, ' ', a.apellido) AS alumno, s.motivo, s.fecha_inicio, s.fecha_fin, s.estado
      FROM suspensiones s
      JOIN alumnos a ON a.id_alumno = s.id_alumno
      WHERE s.fecha_inicio <= ? AND s.fecha_fin >= ?
      ORDER BY s.fecha_inicio, a.nombre, a.apellido`;
    const [rows]: any = await connector.query(query, [fechaFin, fechaInicio]);
    return rows;
  }
}
