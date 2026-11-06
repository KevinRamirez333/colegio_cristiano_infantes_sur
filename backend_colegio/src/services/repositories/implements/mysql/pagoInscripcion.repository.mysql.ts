import { PagoInscripcionRepository } from '../../pagoInscripcion.repository';
import { PagoInscripcion, PagoInscripcionConDetalle } from '../../domain/pagoInscripcion';
import { DetallePagoInscripcion } from '../../domain/detallePagoInscripcion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { leerEncargadoYCiclo } from '../../../../common/persistence/bitacora/leerEncargadoYCiclo.mysql';
import { describirPagoParaBitacora } from '../../../../common/utils/bitacora/describirPago';

// alumnos: mismo patrón de subconsulta GROUP_CONCAT que ya usan alumnos.encargados
// y encargados.alumnos, para mostrar "a quién se le cobró" en el listado sin tener
// que abrir el detalle de cada pago.
const QUERY_CABECERA = `SELECT p.id_pago, p.id_encargado, p.id_ciclo, p.numero_comprobante, p.fecha, p.total,
  CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(e.nombre, ' ', e.apellido) AS encargado,
  c.anio AS ciclo_anio, c.descripcion AS ciclo_descripcion,
  (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
   FROM detalle_pago_inscripciones d
   INNER JOIN alumnos al ON al.id_alumno = d.id_alumno
   WHERE d.id_pago = p.id_pago) AS alumnos
  FROM pago_inscripciones p
  INNER JOIN encargados e ON e.id_encargado = p.id_encargado
  INNER JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo`;

// El descuento adicional (ej. hermanos, caso especial) es manual y se suma al
// descuento por pronto pago; nunca puede dejar el subtotal en negativo.
function calcularSubtotal(montoBase: number, descuentoProntoPago: number, descuentoAdicional: number): number {
  const subtotal = montoBase - descuentoProntoPago - descuentoAdicional;
  if (subtotal < 0) {
    throw new Error('La suma de los descuentos no puede ser mayor al monto de inscripción');
  }
  return subtotal;
}

export class PagoInscripcionRepositoryMySQL implements PagoInscripcionRepository {
  async crearPagoConDetalle(
    pago: PagoInscripcion,
    lineas: DetallePagoInscripcion[],
    infoAutor: InfoAutorBitacora,
  ): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filasDescuento]: any = await conexion.query(
        `select monto_descuento, (fecha_limite is not null and fecha_limite >= ?) as aplica_descuento
         from descuento_inscripcion where id_ciclo = ?`,
        [pago.fecha, pago.id_ciclo],
      );
      const montoDescuento = filasDescuento.length > 0 ? Number(filasDescuento[0].monto_descuento) : 0;
      const aplicaDescuento = filasDescuento.length > 0 && !!filasDescuento[0].aplica_descuento;

      const lineasCalculadas: DetallePagoInscripcion[] = [];
      let total = 0;
      for (const linea of lineas) {
        const [rows]: any = await conexion.query(
          'select monto from precios_inscripcion where id_grado = ? and id_ciclo = ? and estado = 1 for update',
          [linea.id_grado, pago.id_ciclo],
        );
        if (rows.length === 0) {
          throw new Error('No hay precio de inscripción configurado para este grado en este ciclo');
        }
        const montoBase = Number(rows[0].monto);
        const descuentoProntoPago = aplicaDescuento ? montoDescuento : 0;
        const descuentoAdicional = Number(linea.descuento_adicional ?? 0);
        const subtotal = calcularSubtotal(montoBase, descuentoProntoPago, descuentoAdicional);
        total += subtotal;
        lineasCalculadas.push({
          ...linea,
          monto_base: montoBase,
          desc_pronto_pago: descuentoProntoPago,
          descuento_adicional: descuentoAdicional,
          motivo_descuento: linea.motivo_descuento ?? null,
          subtotal,
        });
      }

      const queryPago = 'insert into pago_inscripciones (id_encargado, id_ciclo, numero_comprobante, fecha, total) values (?, ?, ?, ?, ?)';
      const [resultPago]: any = await conexion.query(queryPago, [
        pago.id_encargado,
        pago.id_ciclo,
        pago.numero_comprobante,
        pago.fecha,
        total,
      ]);
      const idPago = resultPago.insertId;

      const queryDetalle = `insert into detalle_pago_inscripciones
        (id_pago, id_alumno, id_grado, monto_base, desc_pronto_pago, descuento_adicional, motivo_descuento, subtotal) values ?`;
      const values = lineasCalculadas.map((l) => [
        idPago,
        l.id_alumno,
        l.id_grado,
        l.monto_base,
        l.desc_pronto_pago,
        l.descuento_adicional,
        l.motivo_descuento,
        l.subtotal,
      ]);
      await conexion.query(queryDetalle, [values]);

      const [nombresDetalle]: any = await conexion.query(
        `select concat(a.nombre, ' ', a.apellido) as alumno, g.nombre as grado
         from detalle_pago_inscripciones d
         inner join alumnos a on a.id_alumno = d.id_alumno
         inner join grados g on g.id_grado = d.id_grado
         where d.id_pago = ?`,
        [idPago],
      );
      const { encargado, anio } = await leerEncargadoYCiclo(conexion, pago.id_encargado, pago.id_ciclo);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGO_INSCRIPCIONES,
        registro_id: idPago,
        descripcion_resumen: describirPagoParaBitacora(
          'Pago de inscripción',
          idPago,
          encargado,
          total,
          anio,
          pago.numero_comprobante,
        ),
        proceso: PROCESOS_BITACORA.PAGOS_INSCRIPCION,
        accion: 'INSERT',
        datos_nuevos: {
          encargado,
          comprobante: pago.numero_comprobante,
          fecha: pago.fecha,
          monto_total: total,
          detalle: nombresDetalle.map((fila: any) => `${fila.alumno} - ${fila.grado}`),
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

  async obtenerPagosPorCiclo(idCiclo: number): Promise<PagoInscripcion[]> {
    const query = `${QUERY_CABECERA} WHERE p.id_ciclo = ? ORDER BY p.fecha DESC, p.id_pago DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }

  async obtenerPagoPorId(id: number): Promise<PagoInscripcion | null> {
    const query = `SELECT id_pago, id_encargado, id_ciclo, fecha, total,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM pago_inscripciones WHERE id_pago = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) return null;
    return rows[0] as PagoInscripcion;
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null> {
    const queryCabecera = `${QUERY_CABECERA} WHERE p.id_pago = ?`;
    const [filasCabecera]: any = await connector.query(queryCabecera, [id]);
    if (filasCabecera.length === 0) return null;
    const queryDetalle = `SELECT d.id_detalle, d.id_pago, d.id_alumno, d.id_grado,
      d.monto_base, d.desc_pronto_pago, d.descuento_adicional, d.motivo_descuento, d.subtotal,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      CONCAT(g.nombre, ' ', n.nombre) AS grado
      FROM detalle_pago_inscripciones d
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      INNER JOIN grados g ON g.id_grado = d.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE d.id_pago = ?`;
    const [detalle]: any = await connector.query(queryDetalle, [id]);
    return { ...(filasCabecera[0] as PagoInscripcion), detalle };
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [cabecera]: any = await conexion.query(
        `select concat(e.nombre, ' ', e.apellido) as encargado, p.total, p.numero_comprobante, c.anio
         from pago_inscripciones p
         inner join encargados e on e.id_encargado = p.id_encargado
         inner join ciclo_escolar c on c.id_ciclo = p.id_ciclo
         where p.id_pago = ? for update`,
        [id],
      );

      await conexion.query('update pago_inscripciones set estado = false where id_pago = ?', [id]);

      // El servicio ya validó que el pago estaba activo, por eso el estado anterior es 'activo'.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGO_INSCRIPCIONES,
        registro_id: id,
        descripcion_resumen: describirPagoParaBitacora(
          'Pago de inscripción',
          id,
          cabecera[0].encargado,
          cabecera[0].total,
          cabecera[0].anio,
          cabecera[0].numero_comprobante,
        ),
        proceso: PROCESOS_BITACORA.PAGOS_INSCRIPCION,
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
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.PAGO_INSCRIPCIONES, idPago);
  }

  async existeComprobanteEnCiclo(numeroComprobante: string, idCiclo: number): Promise<boolean> {
    const [rows]: any = await connector.query(
      'SELECT id_pago FROM pago_inscripciones WHERE numero_comprobante = ? AND id_ciclo = ? LIMIT 1',
      [numeroComprobante, idCiclo],
    );
    return rows.length > 0;
  }

  async existePagoActivoParaAlumnoYCiclo(idAlumno: string, idCiclo: number): Promise<boolean> {
    const query = `SELECT d.id_detalle
      FROM detalle_pago_inscripciones d
      INNER JOIN pago_inscripciones p ON p.id_pago = d.id_pago
      WHERE d.id_alumno = ? AND p.id_ciclo = ? AND p.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idCiclo]);
    return rows.length > 0;
  }

  async tieneAlumnoAsignadoEnPago(idPago: number): Promise<boolean> {
    const query = `SELECT i.id_inscripcion
      FROM detalle_pago_inscripciones d
      INNER JOIN pago_inscripciones p ON p.id_pago = d.id_pago
      INNER JOIN inscripciones i ON i.id_alumno = d.id_alumno
      INNER JOIN grado_seccion gs ON gs.id_grado_seccion = i.id_grado_seccion AND gs.id_ciclo = p.id_ciclo
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      WHERE d.id_pago = ? AND i.estado = 1 AND a.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idPago]);
    return rows.length > 0;
  }

  async obtenerGradoPagado(
    idAlumno: string,
    idCiclo: number,
  ): Promise<{ id_grado: number; grado: string; nivel: string } | null> {
    const query = `SELECT d.id_grado, g.nombre AS grado, n.nombre AS nivel
      FROM detalle_pago_inscripciones d
      INNER JOIN pago_inscripciones p ON p.id_pago = d.id_pago
      INNER JOIN grados g ON g.id_grado = d.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE d.id_alumno = ? AND p.id_ciclo = ? AND p.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idCiclo]);
    if (rows.length === 0) return null;
    return rows[0];
  }

  async obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoInscripcionConDetalle[]> {
    const queryCabecera = `${QUERY_CABECERA}
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha BETWEEN ? AND ?
      ORDER BY p.fecha ASC, p.id_pago ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, fechaInicio, fechaFin]);
    if (cabeceras.length === 0) {
      return [];
    }

    const idsPago = cabeceras.map((cabecera: PagoInscripcion) => cabecera.id_pago);
    const queryDetalle = `SELECT d.id_detalle, d.id_pago, d.id_alumno, d.id_grado,
      d.monto_base, d.desc_pronto_pago, d.descuento_adicional, d.motivo_descuento, d.subtotal,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      CONCAT(g.nombre, ' ', n.nombre) AS grado
      FROM detalle_pago_inscripciones d
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      INNER JOIN grados g ON g.id_grado = d.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE d.id_pago IN (?)`;
    const [detalle]: any = await connector.query(queryDetalle, [idsPago]);

    const detallePorPago = new Map<number, DetallePagoInscripcion[]>();
    for (const linea of detalle as DetallePagoInscripcion[]) {
      const idPago = linea.id_pago as number;
      const lineasDelPago = detallePorPago.get(idPago) ?? [];
      lineasDelPago.push(linea);
      detallePorPago.set(idPago, lineasDelPago);
    }

    return cabeceras.map((cabecera: PagoInscripcion) => ({
      ...cabecera,
      detalle: detallePorPago.get(cabecera.id_pago as number) ?? [],
    }));
  }
}
