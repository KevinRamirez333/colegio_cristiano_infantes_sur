import { PagoUniformeRepository } from '../../pagoUniforme.repository';
import { PagoUniforme, PagoUniformeConDetalle } from '../../domain/pagoUniforme';
import { DetallePagoUniforme } from '../../domain/detallePagoUniforme';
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
   FROM detalle_pago_uniforme d
   INNER JOIN alumnos al ON al.id_alumno = d.id_alumno
   WHERE d.id_pago = p.id_pago) AS alumnos
  FROM pagos_uniformes p
  INNER JOIN encargados e ON e.id_encargado = p.id_encargado
  INNER JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo`;

export class PagoUniformeRepositoryMySQL implements PagoUniformeRepository {
  async crearPagoConDetalle(
    pago: PagoUniforme,
    lineas: DetallePagoUniforme[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const lineasCalculadas: DetallePagoUniforme[] = [];
      let total = 0;
      for (const linea of lineas) {
        // El precio vive en el uniforme; las existencias, en la fila uniforme_talla.
        const [rows]: any = await conexion.query(
          `select u.monto, ut.existencias
            from uniforme_talla ut
            inner join uniformes u on u.id_uniforme = ut.id_uniforme
            where ut.id_uniforme_talla = ? for update`,
          [linea.id_uniforme_talla],
        );
        if (rows.length === 0) {
          throw new ErrorNoEncontrado('Uniforme no encontrado');
        }
        const precioUnitario = Number(rows[0].monto);
        const existencias = Number(rows[0].existencias);
        if (existencias < linea.cantidad) {
          throw new Error('No hay existencias suficientes para completar el pago');
        }
        const subtotal = precioUnitario * linea.cantidad;
        total += subtotal;
        lineasCalculadas.push({ ...linea, precio_unitario: precioUnitario, subtotal });
        await conexion.query(
          'update uniforme_talla set existencias = existencias - ? where id_uniforme_talla = ?',
          [linea.cantidad, linea.id_uniforme_talla],
        );
      }

      const queryPago = 'insert into pagos_uniformes (id_encargado, id_ciclo, fecha, total) values (?, ?, ?, ?)';
      const [resultPago]: any = await conexion.query(queryPago, [
        pago.id_encargado,
        pago.id_ciclo,
        pago.fecha,
        total,
      ]);
      const idPago = resultPago.insertId;

      const queryDetalle = `insert into detalle_pago_uniforme
        (id_pago, id_uniforme_talla, id_alumno, cantidad, precio_unitario, subtotal) values ?`;
      const values = lineasCalculadas.map((l) => [
        idPago,
        l.id_uniforme_talla,
        l.id_alumno,
        l.cantidad,
        l.precio_unitario,
        l.subtotal,
      ]);
      await conexion.query(queryDetalle, [values]);

      const [nombresDetalle]: any = await conexion.query(
        `select concat(a.nombre, ' ', a.apellido) as alumno, u.nombre as uniforme, t.nombre as talla, d.cantidad
         from detalle_pago_uniforme d
         inner join uniforme_talla ut on ut.id_uniforme_talla = d.id_uniforme_talla
         inner join uniformes u on u.id_uniforme = ut.id_uniforme
         inner join tallas t on t.id_talla = ut.id_talla
         inner join alumnos a on a.id_alumno = d.id_alumno
         where d.id_pago = ?`,
        [idPago],
      );
      const { encargado, anio } = await leerEncargadoYCiclo(conexion, pago.id_encargado, pago.id_ciclo);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_UNIFORMES,
        registro_id: idPago,
        descripcion_resumen: describirPagoParaBitacora('Pago de uniformes', idPago, encargado, total, anio),
        proceso: PROCESOS_BITACORA.PAGOS_UNIFORMES,
        accion: 'INSERT',
        motivo: motivoBitacora,
        datos_nuevos: {
          encargado,
          fecha: pago.fecha,
          monto_total: total,
          detalle: nombresDetalle.map(
            (fila: any) => `${fila.alumno} - ${fila.uniforme} talla ${fila.talla} x${fila.cantidad}`,
          ),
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

  async obtenerPagosPorCiclo(idCiclo: number): Promise<PagoUniforme[]> {
    const query = `${QUERY_CABECERA} WHERE p.id_ciclo = ? ORDER BY p.fecha DESC, p.id_pago DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }

  async obtenerPagoPorId(id: number): Promise<PagoUniforme | null> {
    const query = `SELECT id_pago, id_encargado, id_ciclo, fecha, total,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM pagos_uniformes WHERE id_pago = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as PagoUniforme;
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoUniformeConDetalle | null> {
    const queryCabecera = `${QUERY_CABECERA} WHERE p.id_pago = ?`;
    const [filasCabecera]: any = await connector.query(queryCabecera, [id]);
    if (filasCabecera.length === 0) {
      return null;
    }
    const queryDetalle = `SELECT d.id_detalle, d.id_pago, d.id_uniforme_talla, d.id_alumno, d.cantidad,
      d.precio_unitario, d.subtotal,
      u.nombre AS uniforme, t.nombre AS talla,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno
      FROM detalle_pago_uniforme d
      INNER JOIN uniforme_talla ut ON ut.id_uniforme_talla = d.id_uniforme_talla
      INNER JOIN uniformes u ON u.id_uniforme = ut.id_uniforme
      INNER JOIN tallas t ON t.id_talla = ut.id_talla
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      WHERE d.id_pago = ?`;
    const [detalle]: any = await connector.query(queryDetalle, [id]);
    return { ...(filasCabecera[0] as PagoUniforme), detalle };
  }

  async obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoUniformeConDetalle[]> {
    const queryCabecera = `${QUERY_CABECERA}
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha BETWEEN ? AND ?
      ORDER BY p.fecha ASC, p.id_pago ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, fechaInicio, fechaFin]);
    if (cabeceras.length === 0) {
      return [];
    }

    const idsPago = cabeceras.map((cabecera: PagoUniforme) => cabecera.id_pago);
    const queryDetalle = `SELECT d.id_detalle, d.id_pago, d.id_uniforme_talla, d.id_alumno, d.cantidad,
      d.precio_unitario, d.subtotal,
      u.nombre AS uniforme, t.nombre AS talla,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno
      FROM detalle_pago_uniforme d
      INNER JOIN uniforme_talla ut ON ut.id_uniforme_talla = d.id_uniforme_talla
      INNER JOIN uniformes u ON u.id_uniforme = ut.id_uniforme
      INNER JOIN tallas t ON t.id_talla = ut.id_talla
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      WHERE d.id_pago IN (?)`;
    const [detalle]: any = await connector.query(queryDetalle, [idsPago]);

    const detallePorPago = new Map<number, DetallePagoUniforme[]>();
    for (const linea of detalle as DetallePagoUniforme[]) {
      const idPago = linea.id_pago as number;
      const lineasDelPago = detallePorPago.get(idPago) ?? [];
      lineasDelPago.push(linea);
      detallePorPago.set(idPago, lineasDelPago);
    }

    return cabeceras.map((cabecera: PagoUniforme) => ({
      ...cabecera,
      detalle: detallePorPago.get(cabecera.id_pago as number) ?? [],
    }));
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [cabecera]: any = await conexion.query(
        `select concat(e.nombre, ' ', e.apellido) as encargado, p.total, c.anio
         from pagos_uniformes p
         inner join encargados e on e.id_encargado = p.id_encargado
         inner join ciclo_escolar c on c.id_ciclo = p.id_ciclo
         where p.id_pago = ? for update`,
        [id],
      );

      const [lineas]: any = await conexion.query(
        'select id_uniforme_talla, cantidad from detalle_pago_uniforme where id_pago = ?',
        [id],
      );
      for (const linea of lineas) {
        await conexion.query(
          'update uniforme_talla set existencias = existencias + ? where id_uniforme_talla = ?',
          [linea.cantidad, linea.id_uniforme_talla],
        );
      }
      await conexion.query('update pagos_uniformes set estado = false where id_pago = ?', [id]);

      // El servicio ya validó que el pago estaba activo, por eso el estado anterior es 'activo'.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_UNIFORMES,
        registro_id: id,
        descripcion_resumen: describirPagoParaBitacora(
          'Pago de uniformes',
          id,
          cabecera[0].encargado,
          cabecera[0].total,
          cabecera[0].anio,
        ),
        proceso: PROCESOS_BITACORA.PAGOS_UNIFORMES,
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
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.PAGOS_UNIFORMES, idPago);
  }
}
