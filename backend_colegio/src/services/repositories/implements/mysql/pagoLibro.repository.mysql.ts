import { PagoLibroRepository } from '../../pagoLibro.repository';
import { PagoLibro, PagoLibroConDetalle } from '../../domain/pagoLibro';
import { DetallePagoLibro } from '../../domain/detallePagoLibro';
import { ResumenLibroVendido } from '../../../interfaces/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/resumenLibroVendido';
import { ResumenPaqueteVendido } from '../../../interfaces/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/resumenPaqueteVendido';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { leerEncargadoYCiclo } from '../../../../common/persistence/bitacora/leerEncargadoYCiclo.mysql';
import { describirPagoParaBitacora } from '../../../../common/utils/bitacora/describirPago';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

// alumnos: mismo patrón de subconsulta GROUP_CONCAT que ya usa pagoInscripcion.
const QUERY_CABECERA = `SELECT p.id_pago_libro, p.id_encargado, p.id_ciclo, p.fecha, p.total,
  CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(e.nombre, ' ', e.apellido) AS encargado,
  c.anio AS ciclo_anio, c.descripcion AS ciclo_descripcion,
  (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
   FROM detalle_pago_libro d
   INNER JOIN alumnos al ON al.id_alumno = d.id_alumno
   WHERE d.id_pago_libro = p.id_pago_libro) AS alumnos
  FROM pagos_libros p
  INNER JOIN encargados e ON e.id_encargado = p.id_encargado
  INNER JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo`;

export class PagoLibroRepositoryMySQL implements PagoLibroRepository {
  async crearPagoConDetalle(
    pago: PagoLibro,
    lineas: DetallePagoLibro[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const lineasCalculadas: DetallePagoLibro[] = [];
      // Paralelo a lineasCalculadas: ids de los libros que se descontaron en cada línea
      // (vacío para libros sueltos). Se guardan en detalle_pago_libro_paquete para poder
      // reponer exactamente lo mismo al anular, aunque el paquete cambie después.
      const librosPorLinea: number[][] = [];
      let total = 0;
      for (const linea of lineas) {
        if (linea.tipo === 'libro') {
          const [rows]: any = await conexion.query(
            'select monto, existencias from libros where id_libro = ? and estado = 1 for update',
            [linea.id_libro],
          );
          if (rows.length === 0) {
            throw new ErrorNoEncontrado('Libro no encontrado');
          }
          if (Number(rows[0].existencias) < 1) {
            throw new Error('No hay existencias suficientes del libro seleccionado');
          }
          const precioUnitario = Number(rows[0].monto);
          total += precioUnitario;
          lineasCalculadas.push({ ...linea, precio_unitario: precioUnitario, subtotal: precioUnitario });
          librosPorLinea.push([]);
          await conexion.query('update libros set existencias = existencias - 1 where id_libro = ?', [linea.id_libro]);
        } else {
          const [librosPaquete]: any = await conexion.query(
            `select l.id_libro, l.monto, l.existencias
             from paquete_libros pl
             inner join libros l on l.id_libro = pl.id_libro
             where pl.id_paquete = ? and pl.estado = 1 and l.estado = 1
             for update`,
            [linea.id_paquete],
          );
          if (librosPaquete.length === 0) {
            throw new Error('Este paquete no tiene libros vinculados');
          }
          const sinExistencias = librosPaquete.some((l: any) => Number(l.existencias) < 1);
          if (sinExistencias) {
            throw new Error('No hay existencias suficientes de uno de los libros del paquete');
          }
          const precioUnitario = librosPaquete.reduce((suma: number, l: any) => suma + Number(l.monto), 0);
          total += precioUnitario;
          lineasCalculadas.push({ ...linea, precio_unitario: precioUnitario, subtotal: precioUnitario });
          librosPorLinea.push(librosPaquete.map((l: any) => l.id_libro));
          for (const libro of librosPaquete) {
            await conexion.query('update libros set existencias = existencias - 1 where id_libro = ?', [libro.id_libro]);
          }
        }
      }

      const queryPago = 'insert into pagos_libros (id_encargado, id_ciclo, fecha, total) values (?, ?, ?, ?)';
      const [resultPago]: any = await conexion.query(queryPago, [pago.id_encargado, pago.id_ciclo, pago.fecha, total]);
      const idPagoLibro = resultPago.insertId;

      // Una por una: se necesita el id_detalle de cada línea de paquete para guardar sus libros.
      const queryDetalle = `insert into detalle_pago_libro
        (id_pago_libro, id_alumno, tipo, id_libro, id_paquete, precio_unitario, subtotal)
        values (?, ?, ?, ?, ?, ?, ?)`;
      for (const [indice, l] of lineasCalculadas.entries()) {
        const [resultDetalle]: any = await conexion.query(queryDetalle, [
          idPagoLibro,
          l.id_alumno,
          l.tipo,
          l.tipo === 'libro' ? l.id_libro : null,
          l.tipo === 'paquete' ? l.id_paquete : null,
          l.precio_unitario,
          l.subtotal,
        ]);
        const filasLibrosDelPaquete = (librosPorLinea[indice] ?? []).map((idLibro) => [resultDetalle.insertId, idLibro]);
        if (filasLibrosDelPaquete.length > 0) {
          await conexion.query('insert into detalle_pago_libro_paquete (id_detalle, id_libro) values ?', [
            filasLibrosDelPaquete,
          ]);
        }
      }

      const [nombresDetalle]: any = await conexion.query(
        `select concat(a.nombre, ' ', a.apellido) as alumno, coalesce(l.nombre, pq.nombre) as item
         from detalle_pago_libro d
         inner join alumnos a on a.id_alumno = d.id_alumno
         left join libros l on l.id_libro = d.id_libro
         left join paquetes pq on pq.id_paquete = d.id_paquete
         where d.id_pago_libro = ?`,
        [idPagoLibro],
      );
      const { encargado, anio } = await leerEncargadoYCiclo(conexion, pago.id_encargado, pago.id_ciclo);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_LIBROS,
        registro_id: idPagoLibro,
        descripcion_resumen: describirPagoParaBitacora('Pago de libros', idPagoLibro, encargado, total, anio),
        proceso: PROCESOS_BITACORA.PAGOS_LIBROS,
        accion: 'INSERT',
        motivo: motivoBitacora,
        datos_nuevos: {
          encargado,
          fecha: pago.fecha,
          monto_total: total,
          detalle: nombresDetalle.map((fila: any) => `${fila.alumno} - ${fila.item}`),
        },
      });

      await conexion.commit();
      return idPagoLibro;
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }

  async obtenerPagosPorCiclo(idCiclo: number): Promise<PagoLibro[]> {
    const query = `${QUERY_CABECERA} WHERE p.id_ciclo = ? ORDER BY p.fecha DESC, p.id_pago_libro DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }

  async obtenerPagoPorId(id: number): Promise<PagoLibro | null> {
    const query = `SELECT id_pago_libro, id_encargado, id_ciclo, fecha, total,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM pagos_libros WHERE id_pago_libro = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) return null;
    return rows[0] as PagoLibro;
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoLibroConDetalle | null> {
    const queryCabecera = `${QUERY_CABECERA} WHERE p.id_pago_libro = ?`;
    const [filasCabecera]: any = await connector.query(queryCabecera, [id]);
    if (filasCabecera.length === 0) return null;
    const queryDetalle = `SELECT d.id_detalle, d.id_pago_libro, d.id_alumno, d.tipo, d.id_libro, d.id_paquete,
      d.precio_unitario, d.subtotal,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      COALESCE(l.nombre, pq.nombre) AS nombre
      FROM detalle_pago_libro d
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      LEFT JOIN libros l ON l.id_libro = d.id_libro
      LEFT JOIN paquetes pq ON pq.id_paquete = d.id_paquete
      WHERE d.id_pago_libro = ?`;
    const [detalle]: any = await connector.query(queryDetalle, [id]);
    return { ...(filasCabecera[0] as PagoLibro), detalle };
  }

  async obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoLibroConDetalle[]> {
    const queryCabecera = `${QUERY_CABECERA}
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha BETWEEN ? AND ?
      ORDER BY p.fecha ASC, p.id_pago_libro ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, fechaInicio, fechaFin]);
    if (cabeceras.length === 0) {
      return [];
    }

    const idsPago = cabeceras.map((cabecera: PagoLibro) => cabecera.id_pago_libro);
    const queryDetalle = `SELECT d.id_detalle, d.id_pago_libro, d.id_alumno, d.tipo, d.id_libro, d.id_paquete,
      d.precio_unitario, d.subtotal,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      COALESCE(l.nombre, pq.nombre) AS nombre
      FROM detalle_pago_libro d
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      LEFT JOIN libros l ON l.id_libro = d.id_libro
      LEFT JOIN paquetes pq ON pq.id_paquete = d.id_paquete
      WHERE d.id_pago_libro IN (?)`;
    const [detalle]: any = await connector.query(queryDetalle, [idsPago]);

    const detallePorPago = new Map<number, DetallePagoLibro[]>();
    for (const linea of detalle as DetallePagoLibro[]) {
      const idPago = linea.id_pago_libro as number;
      const lineasDelPago = detallePorPago.get(idPago) ?? [];
      lineasDelPago.push(linea);
      detallePorPago.set(idPago, lineasDelPago);
    }

    return cabeceras.map((cabecera: PagoLibro) => ({
      ...cabecera,
      detalle: detallePorPago.get(cabecera.id_pago_libro as number) ?? [],
    }));
  }

  async obtenerResumenLibrosVendidos(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ResumenLibroVendido[]> {
    const query = `SELECT
        l.id_libro,
        l.nombre,
        COUNT(*) AS cantidad,
        SUM(d.subtotal) AS monto,
        (
          SELECT GROUP_CONCAT(DISTINCT g.nombre ORDER BY g.nombre SEPARATOR ', ')
          FROM libro_grado lg
          INNER JOIN grados g ON g.id_grado = lg.id_grado
          WHERE lg.id_libro = l.id_libro AND lg.estado = 1
        ) AS grados
      FROM detalle_pago_libro d
      INNER JOIN pagos_libros p ON p.id_pago_libro = d.id_pago_libro
      INNER JOIN libros l ON l.id_libro = d.id_libro
      WHERE d.tipo = 'libro'
        AND p.estado = 1
        AND p.id_ciclo = ?
        AND p.fecha BETWEEN ? AND ?
      GROUP BY l.id_libro, l.nombre
      ORDER BY l.nombre`;
    const [filas]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return (filas as any[]).map((fila) => ({
      id_libro: fila.id_libro,
      nombre: fila.nombre,
      grados: fila.grados,
      cantidad: Number(fila.cantidad),
      monto: Number(fila.monto),
    }));
  }

  async obtenerResumenPaquetesVendidos(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ResumenPaqueteVendido[]> {
    const query = `SELECT
        pq.id_paquete,
        pq.nombre,
        g.nombre AS grado,
        COUNT(*) AS cantidad,
        SUM(d.subtotal) AS monto
      FROM detalle_pago_libro d
      INNER JOIN pagos_libros p ON p.id_pago_libro = d.id_pago_libro
      INNER JOIN paquetes pq ON pq.id_paquete = d.id_paquete
      INNER JOIN grados g ON g.id_grado = pq.id_grado
      WHERE d.tipo = 'paquete'
        AND p.estado = 1
        AND p.id_ciclo = ?
        AND p.fecha BETWEEN ? AND ?
      GROUP BY pq.id_paquete, pq.nombre, g.nombre
      ORDER BY g.nombre, pq.nombre`;
    const [filas]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return (filas as any[]).map((fila) => ({
      id_paquete: fila.id_paquete,
      nombre: fila.nombre,
      grado: fila.grado,
      cantidad: Number(fila.cantidad),
      monto: Number(fila.monto),
    }));
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [cabecera]: any = await conexion.query(
        `select concat(e.nombre, ' ', e.apellido) as encargado, p.total, c.anio
         from pagos_libros p
         inner join encargados e on e.id_encargado = p.id_encargado
         inner join ciclo_escolar c on c.id_ciclo = p.id_ciclo
         where p.id_pago_libro = ? for update`,
        [id],
      );

      const [lineas]: any = await conexion.query(
        'select id_detalle, tipo, id_libro, id_paquete from detalle_pago_libro where id_pago_libro = ?',
        [id],
      );
      for (const linea of lineas) {
        if (linea.tipo === 'libro') {
          await conexion.query('update libros set existencias = existencias + 1 where id_libro = ?', [linea.id_libro]);
        } else {
          // Se repone exactamente lo que se descontó al cobrar (detalle_pago_libro_paquete),
          // aunque el paquete haya cambiado de composición desde entonces.
          const [librosCobradosDelPaquete]: any = await conexion.query(
            'select id_libro from detalle_pago_libro_paquete where id_detalle = ?',
            [linea.id_detalle],
          );
          // Pagos anteriores a esa tabla y sin relleno: no se guardó qué libros se descontaron,
          // así que se usa la composición vigente del paquete (puede no coincidir si cambió).
          const librosPaquete =
            librosCobradosDelPaquete.length > 0
              ? librosCobradosDelPaquete
              : (
                  await conexion.query(
                    `select l.id_libro
                     from paquete_libros pl
                     inner join libros l on l.id_libro = pl.id_libro
                     where pl.id_paquete = ? and pl.estado = 1 and l.estado = 1`,
                    [linea.id_paquete],
                  )
                )[0];
          for (const libro of librosPaquete) {
            await conexion.query('update libros set existencias = existencias + 1 where id_libro = ?', [libro.id_libro]);
          }
        }
      }

      await conexion.query('update pagos_libros set estado = false where id_pago_libro = ?', [id]);

      // El servicio ya validó que el pago estaba activo, por eso el estado anterior es 'activo'.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_LIBROS,
        registro_id: id,
        descripcion_resumen: describirPagoParaBitacora(
          'Pago de libros',
          id,
          cabecera[0].encargado,
          cabecera[0].total,
          cabecera[0].anio,
        ),
        proceso: PROCESOS_BITACORA.PAGOS_LIBROS,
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
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.PAGOS_LIBROS, idPago);
  }
}
