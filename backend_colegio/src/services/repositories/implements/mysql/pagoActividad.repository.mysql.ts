import { PagoActividadRepository } from '../../pagoActividad.repository';
import { PagoActividad, PagoActividadConDetalle } from '../../domain/pagoActividad';
import { DetallePagoActividad } from '../../domain/detallePagoActividad';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { leerEncargadoYCiclo } from '../../../../common/persistence/bitacora/leerEncargadoYCiclo.mysql';
import { describirPagoParaBitacora } from '../../../../common/utils/bitacora/describirPago';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

const QUERY_CABECERA = `SELECT p.id_pago, p.id_encargado, p.id_ciclo, p.fecha, p.total,
  CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(e.nombre, ' ', e.apellido) AS encargado,
  c.anio AS ciclo_anio, c.descripcion AS ciclo_descripcion,
  (SELECT GROUP_CONCAT(DISTINCT CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
   FROM detalle_pago_actividad d
   INNER JOIN alumnos al ON al.id_alumno = d.id_alumno
   WHERE d.id_pago = p.id_pago) AS alumnos
  FROM pagos_actividades p
  INNER JOIN encargados e ON e.id_encargado = p.id_encargado
  INNER JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo`;

export class PagoActividadRepositoryMySQL implements PagoActividadRepository {
  async crearPagoConDetalle(
    pago: PagoActividad,
    lineas: DetallePagoActividad[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const lineasCalculadas: DetallePagoActividad[] = [];
      let total = 0;
      for (const linea of lineas) {
        const [rows]: any = await conexion.query('select monto from actividades where id_actividad = ? for update', [
          linea.id_actividad,
        ]);
        if (rows.length === 0) {
          throw new ErrorNoEncontrado('Actividad no encontrada');
        }
        const precioUnitario = Number(rows[0].monto);
        const subtotal = precioUnitario;
        total += subtotal;
        lineasCalculadas.push({ ...linea, precio_unitario: precioUnitario, subtotal });
      }

      const queryPago = 'insert into pagos_actividades (id_encargado, id_ciclo, fecha, total) values (?, ?, ?, ?)';
      const [resultPago]: any = await conexion.query(queryPago, [
        pago.id_encargado,
        pago.id_ciclo,
        pago.fecha,
        total,
      ]);
      const idPago = resultPago.insertId;

      const queryDetalle = `insert into detalle_pago_actividad
        (id_pago, id_actividad, id_alumno, precio_unitario, subtotal) values ?`;
      const values = lineasCalculadas.map((l) => [idPago, l.id_actividad, l.id_alumno, l.precio_unitario, l.subtotal]);
      await conexion.query(queryDetalle, [values]);

      const [nombresDetalle]: any = await conexion.query(
        `select concat(a.nombre, ' ', a.apellido) as alumno, act.nombre as actividad
         from detalle_pago_actividad d
         inner join actividades act on act.id_actividad = d.id_actividad
         inner join alumnos a on a.id_alumno = d.id_alumno
         where d.id_pago = ?`,
        [idPago],
      );
      const { encargado, anio } = await leerEncargadoYCiclo(conexion, pago.id_encargado, pago.id_ciclo);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_ACTIVIDADES,
        registro_id: idPago,
        descripcion_resumen: describirPagoParaBitacora('Pago de actividades', idPago, encargado, total, anio),
        proceso: PROCESOS_BITACORA.PAGOS_ACTIVIDADES,
        accion: 'INSERT',
        motivo: motivoBitacora,
        datos_nuevos: {
          encargado,
          fecha: pago.fecha,
          monto_total: total,
          detalle: nombresDetalle.map((fila: any) => `${fila.alumno} - ${fila.actividad}`),
        },
      });

      await conexion.commit();
      return idPago;
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }

  async obtenerPagosPorCiclo(idCiclo: number): Promise<PagoActividad[]> {
    const query = `${QUERY_CABECERA} WHERE p.id_ciclo = ? ORDER BY p.fecha DESC, p.id_pago DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }

  async obtenerPagoPorId(id: number): Promise<PagoActividad | null> {
    const query = `SELECT id_pago, id_encargado, id_ciclo, fecha, total,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM pagos_actividades WHERE id_pago = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as PagoActividad;
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoActividadConDetalle | null> {
    const queryCabecera = `${QUERY_CABECERA} WHERE p.id_pago = ?`;
    const [filasCabecera]: any = await connector.query(queryCabecera, [id]);
    if (filasCabecera.length === 0) {
      return null;
    }
    const queryDetalle = `SELECT d.id_detalle, d.id_pago, d.id_actividad, d.id_alumno,
      d.precio_unitario, d.subtotal,
      act.nombre AS actividad,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno
      FROM detalle_pago_actividad d
      INNER JOIN actividades act ON act.id_actividad = d.id_actividad
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      WHERE d.id_pago = ?`;
    const [detalle]: any = await connector.query(queryDetalle, [id]);
    return { ...(filasCabecera[0] as PagoActividad), detalle };
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [cabecera]: any = await conexion.query(
        `select concat(e.nombre, ' ', e.apellido) as encargado, p.total, c.anio
         from pagos_actividades p
         inner join encargados e on e.id_encargado = p.id_encargado
         inner join ciclo_escolar c on c.id_ciclo = p.id_ciclo
         where p.id_pago = ? for update`,
        [id],
      );

      await conexion.query('update pagos_actividades set estado = false where id_pago = ?', [id]);

      // El servicio ya validó que el pago estaba activo, por eso el estado anterior es 'activo'.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_ACTIVIDADES,
        registro_id: id,
        descripcion_resumen: describirPagoParaBitacora(
          'Pago de actividades',
          id,
          cabecera[0].encargado,
          cabecera[0].total,
          cabecera[0].anio,
        ),
        proceso: PROCESOS_BITACORA.PAGOS_ACTIVIDADES,
        accion: 'ANULACION',
        motivo,
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'anulado' },
      });

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }

  async obtenerHistorialAnulacion(idPago: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.PAGOS_ACTIVIDADES, idPago);
  }

  async existePagoActivoParaAlumnoYActividad(idAlumno: string, idActividad: number): Promise<boolean> {
    const query = `SELECT d.id_detalle
      FROM detalle_pago_actividad d
      INNER JOIN pagos_actividades p ON p.id_pago = d.id_pago
      WHERE d.id_alumno = ? AND d.id_actividad = ? AND p.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idActividad]);
    return rows.length > 0;
  }

  async obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoActividadConDetalle[]> {
    const queryCabecera = `${QUERY_CABECERA}
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha BETWEEN ? AND ?
      ORDER BY p.fecha ASC, p.id_pago ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, fechaInicio, fechaFin]);
    if (cabeceras.length === 0) {
      return [];
    }

    const idsPago = cabeceras.map((cabecera: PagoActividad) => cabecera.id_pago);
    const queryDetalle = `SELECT d.id_detalle, d.id_pago, d.id_actividad, d.id_alumno,
      d.precio_unitario, d.subtotal,
      act.nombre AS actividad,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno
      FROM detalle_pago_actividad d
      INNER JOIN actividades act ON act.id_actividad = d.id_actividad
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      WHERE d.id_pago IN (?)`;
    const [detalle]: any = await connector.query(queryDetalle, [idsPago]);

    const detallePorPago = new Map<number, DetallePagoActividad[]>();
    for (const linea of detalle as DetallePagoActividad[]) {
      const idPago = linea.id_pago as number;
      const lineasDelPago = detallePorPago.get(idPago) ?? [];
      lineasDelPago.push(linea);
      detallePorPago.set(idPago, lineasDelPago);
    }

    return cabeceras.map((cabecera: PagoActividad) => ({
      ...cabecera,
      detalle: detallePorPago.get(cabecera.id_pago as number) ?? [],
    }));
  }
}
