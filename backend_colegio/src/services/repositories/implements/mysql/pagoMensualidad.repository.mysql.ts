import { PagoMensualidadRepository } from '../../pagoMensualidad.repository';
import {
  FiltrosPagosMensualidad,
  PagoMensualidad,
  PagoMensualidadConDetalle,
  TotalesPorEstado,
} from '../../domain/pagoMensualidad';
import { DetallePagoMensualidad } from '../../domain/detallePagoMensualidad';
import { ControlMensualidadFila, MesPendiente, PagoMensualidadDeMes } from '../../domain/controlMensualidad';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { leerEncargadoYCiclo } from '../../../../common/persistence/bitacora/leerEncargadoYCiclo.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { escaparCaracteresLike } from '../../../../common/utils/escaparCaracteresLike';
import { mesesDelCiclo } from '../../../../common/utils/mesesDelCiclo';
import { ErrorConflicto } from '../../../../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

// alumnos: mismo patrón de subconsulta GROUP_CONCAT que ya usan pago_inscripciones
// y encargados.alumnos, para poder buscar el recibo por alumno o por encargado.
const QUERY_CABECERA = `SELECT p.id_pago_mensualidad, p.id_encargado, p.id_ciclo, p.numero_comprobante, p.fecha, p.total,
  CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  CONCAT(e.nombre, ' ', e.apellido) AS encargado,
  c.anio AS ciclo_anio, c.descripcion AS ciclo_descripcion,
  (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
   FROM detalle_pago_mensualidad d
   INNER JOIN alumnos al ON al.id_alumno = d.id_alumno
   WHERE d.id_pago_mensualidad = p.id_pago_mensualidad) AS alumnos,
  (SELECT GROUP_CONCAT(DISTINCT d.mes ORDER BY d.mes SEPARATOR ',')
   FROM detalle_pago_mensualidad d
   WHERE d.id_pago_mensualidad = p.id_pago_mensualidad) AS meses
  FROM pagos_mensualidades p
  INNER JOIN encargados e ON e.id_encargado = p.id_encargado
  INNER JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo`;

const DESDE_PAGOS = `FROM pagos_mensualidades p
  INNER JOIN encargados e ON e.id_encargado = p.id_encargado`;

function armarCondiciones(idCiclo: number, filtros: FiltrosPagosMensualidad, incluirEstado: boolean) {
  const condiciones: string[] = ['p.id_ciclo = ?'];
  const parametros: unknown[] = [idCiclo];

  if (incluirEstado && filtros.estado) {
    condiciones.push('p.estado = ?');
    parametros.push(filtros.estado === 'activo' ? 1 : 0);
  }
  if (filtros.mes) {
    condiciones.push(`EXISTS (SELECT 1 FROM detalle_pago_mensualidad dm
      WHERE dm.id_pago_mensualidad = p.id_pago_mensualidad AND dm.mes = ?)`);
    parametros.push(filtros.mes);
  }
  if (filtros.texto) {
    const patron = `%${escaparCaracteresLike(filtros.texto)}%`;
    condiciones.push(`(CONCAT(e.nombre, ' ', e.apellido) LIKE ? OR p.numero_comprobante LIKE ?
      OR EXISTS (SELECT 1 FROM detalle_pago_mensualidad da
        INNER JOIN alumnos aa ON aa.id_alumno = da.id_alumno
        WHERE da.id_pago_mensualidad = p.id_pago_mensualidad
          AND CONCAT(aa.nombre, ' ', aa.apellido) LIKE ?))`);
    parametros.push(patron, patron, patron);
  }

  return { where: `WHERE ${condiciones.join(' AND ')}`, parametros };
}

export class PagoMensualidadRepositoryMySQL implements PagoMensualidadRepository {
  async crearPagoConDetalle(
    pago: PagoMensualidad,
    lineas: DetallePagoMensualidad[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const lineasCalculadas: DetallePagoMensualidad[] = [];
      let total = 0;
      for (const linea of lineas) {
        const [filasExistente]: any = await conexion.query(
          `SELECT d.id_detalle
           FROM detalle_pago_mensualidad d
           INNER JOIN pagos_mensualidades p ON p.id_pago_mensualidad = d.id_pago_mensualidad
           WHERE d.id_inscripcion = ? AND d.mes = ? AND p.estado = 1
           LIMIT 1`,
          [linea.id_inscripcion, linea.mes],
        );
        if (filasExistente.length > 0) {
          throw new Error(
            `El alumno ${linea.id_alumno} ya tiene pagada la mensualidad del mes ${linea.mes}`,
          );
        }

        const [filasMonto]: any = await conexion.query(
          `SELECT ne.monto_mensual
           FROM inscripciones i
           INNER JOIN grado_seccion gs ON gs.id_grado_seccion = i.id_grado_seccion
           INNER JOIN grados g ON g.id_grado = gs.id_grado
           INNER JOIN nivel_educativo ne ON ne.id_nivel = g.id_nivel
           WHERE i.id_inscripcion = ?
           FOR UPDATE`,
          [linea.id_inscripcion],
        );
        if (filasMonto.length === 0) {
          throw new Error('No se pudo resolver el nivel educativo de la inscripción');
        }
        const montoPagado = Number(filasMonto[0].monto_mensual);
        total += montoPagado;
        lineasCalculadas.push({ ...linea, monto_pagado: montoPagado });
      }

      const queryPago = `insert into pagos_mensualidades
        (id_encargado, id_ciclo, numero_comprobante, fecha, total) values (?, ?, ?, ?, ?)`;
      const [resultPago]: any = await conexion.query(queryPago, [
        pago.id_encargado,
        pago.id_ciclo,
        pago.numero_comprobante,
        pago.fecha,
        total,
      ]);
      const idPagoMensualidad = resultPago.insertId;

      const queryDetalle = `insert into detalle_pago_mensualidad
        (id_pago_mensualidad, id_alumno, id_inscripcion, mes, monto_pagado) values ?`;
      const values = lineasCalculadas.map((l) => [
        idPagoMensualidad,
        l.id_alumno,
        l.id_inscripcion,
        l.mes,
        l.monto_pagado,
      ]);
      try {
        await conexion.query(queryDetalle, [values]);
      } catch (error) {
        const err = error as { code?: string };
        if (err.code === 'ER_DUP_ENTRY') {
          throw new ErrorConflicto('Una de las mensualidades de este pago ya se encuentra registrada. Verifique e intente nuevamente.');
        }
        throw error;
      }

      const [nombresDetalle]: any = await conexion.query(
        `select concat(a.nombre, ' ', a.apellido) as alumno, d.mes
         from detalle_pago_mensualidad d
         inner join alumnos a on a.id_alumno = d.id_alumno
         where d.id_pago_mensualidad = ?
         order by d.mes, a.nombre, a.apellido`,
        [idPagoMensualidad],
      );
      const { encargado, anio } = await leerEncargadoYCiclo(conexion, pago.id_encargado, pago.id_ciclo);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_MENSUALIDADES,
        registro_id: idPagoMensualidad,
        descripcion_resumen: `Pago de mensualidad No. ${idPagoMensualidad} - Ciclo ${anio}`,
        proceso: PROCESOS_BITACORA.PAGOS_MENSUALIDADES,
        accion: 'INSERT',
        motivo: motivoBitacora,
        datos_nuevos: {
          encargado,
          comprobante: pago.numero_comprobante,
          fecha: pago.fecha,
          monto_total: total,
          detalle: nombresDetalle.map((fila: any) => `${fila.alumno} - Mes ${fila.mes}`),
        },
      });

      await conexion.commit();
      return idPagoMensualidad;
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }

  async existeComprobanteEnCiclo(numeroComprobante: string, idCiclo: number): Promise<boolean> {
    const [rows]: any = await connector.query(
      'SELECT id_pago_mensualidad FROM pagos_mensualidades WHERE numero_comprobante = ? AND id_ciclo = ? LIMIT 1',
      [numeroComprobante, idCiclo],
    );
    return rows.length > 0;
  }

  async obtenerPagosPaginados(idCiclo: number, filtros: FiltrosPagosMensualidad): Promise<PagoMensualidad[]> {
    const { where, parametros } = armarCondiciones(idCiclo, filtros, true);
    const query = `${QUERY_CABECERA} ${where}
      ORDER BY p.fecha DESC, p.id_pago_mensualidad DESC
      LIMIT ? OFFSET ?`;
    const desplazamiento = (filtros.pagina - 1) * filtros.por_pagina;
    const [rows]: any = await connector.query(query, [...parametros, filtros.por_pagina, desplazamiento]);
    return rows;
  }

  async contarPagos(idCiclo: number, filtros: FiltrosPagosMensualidad): Promise<number> {
    const { where, parametros } = armarCondiciones(idCiclo, filtros, true);
    const [rows]: any = await connector.query(`SELECT COUNT(*) AS total ${DESDE_PAGOS} ${where}`, parametros);
    return Number(rows[0].total);
  }

  async contarPagosPorEstado(idCiclo: number, filtros: FiltrosPagosMensualidad): Promise<TotalesPorEstado> {
    const { where, parametros } = armarCondiciones(idCiclo, filtros, false);
    const [rows]: any = await connector.query(
      `SELECT p.estado, COUNT(*) AS total ${DESDE_PAGOS} ${where} GROUP BY p.estado`,
      parametros,
    );
    const totales: TotalesPorEstado = { activo: 0, inactivo: 0 };
    for (const fila of rows) {
      totales[fila.estado ? 'activo' : 'inactivo'] = Number(fila.total);
    }
    return totales;
  }

  async obtenerMesesDelCiclo(idCiclo: number): Promise<MesPendiente[]> {
    const [filasCiclo]: any = await connector.query(
      `SELECT DATE_FORMAT(fecha_inicio, '%Y-%m-%d') AS fecha_inicio,
        DATE_FORMAT(fecha_fin, '%Y-%m-%d') AS fecha_fin
       FROM ciclo_escolar WHERE id_ciclo = ?`,
      [idCiclo],
    );
    if (filasCiclo.length === 0) {
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
    }
    return mesesDelCiclo(filasCiclo[0].fecha_inicio, filasCiclo[0].fecha_fin);
  }

  async obtenerPagoPorId(id: number): Promise<PagoMensualidad | null> {
    const query = `SELECT id_pago_mensualidad, id_encargado, id_ciclo, fecha, total,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM pagos_mensualidades WHERE id_pago_mensualidad = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as PagoMensualidad;
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null> {
    const queryCabecera = `${QUERY_CABECERA} WHERE p.id_pago_mensualidad = ?`;
    const [filasCabecera]: any = await connector.query(queryCabecera, [id]);
    if (filasCabecera.length === 0) {
      return null;
    }
    const queryDetalle = `SELECT d.id_detalle, d.id_pago_mensualidad, d.id_alumno, d.id_inscripcion,
      d.mes, c.anio AS anio, d.monto_pagado,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      CONCAT(g.nombre, ' ', n.nombre) AS grado, s.nombre AS seccion
      FROM detalle_pago_mensualidad d
      INNER JOIN pagos_mensualidades pm ON pm.id_pago_mensualidad = d.id_pago_mensualidad
      INNER JOIN ciclo_escolar c ON c.id_ciclo = pm.id_ciclo
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      INNER JOIN inscripciones i ON i.id_inscripcion = d.id_inscripcion
      INNER JOIN grado_seccion gs ON gs.id_grado_seccion = i.id_grado_seccion
      INNER JOIN secciones s ON s.id_seccion = gs.id_seccion
      INNER JOIN grados g ON g.id_grado = gs.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE d.id_pago_mensualidad = ?
      ORDER BY d.mes, a.nombre, a.apellido`;
    const [detalle]: any = await connector.query(queryDetalle, [id]);
    return { ...(filasCabecera[0] as PagoMensualidad), detalle };
  }

  // Igual que cicloEscolar.repository.mysql.ts -> anular: una sola transacción para que la
  // cabecera, las líneas del detalle y la bitácora queden consistentes (o ninguna cambie).
  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        `select c.anio
         from pagos_mensualidades pm
         inner join ciclo_escolar c on c.id_ciclo = pm.id_ciclo
         where pm.id_pago_mensualidad = ? for update`,
        [id],
      );

      await conexion.query('update pagos_mensualidades set estado = false where id_pago_mensualidad = ?', [id]);

      // Las líneas también pasan a anuladas: eso hace que detalle_pago_mensualidad.
      // vigente_para_unicidad (columna calculada) quede en NULL y el índice único
      // (id_inscripcion, mes, vigente_para_unicidad) deje de contar estas líneas, así el
      // mes se puede cobrar de nuevo. Las consultas siguen filtrando por la cabecera.
      await conexion.query('update detalle_pago_mensualidad set estado = false where id_pago_mensualidad = ?', [id]);

      // El servicio ya validó que el pago estaba activo, por eso el estado anterior es 'activo'.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAGOS_MENSUALIDADES,
        registro_id: id,
        descripcion_resumen: `Pago de mensualidad No. ${id} - Ciclo ${filas[0].anio}`,
        proceso: PROCESOS_BITACORA.PAGOS_MENSUALIDADES,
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

  async obtenerHistorialAnulacion(idPagoMensualidad: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.PAGOS_MENSUALIDADES, idPagoMensualidad);
  }

  async obtenerMesesPendientes(idInscripcion: number, idCiclo: number): Promise<MesPendiente[]> {
    const todosLosMeses = await this.obtenerMesesDelCiclo(idCiclo);

    const [filasPagados]: any = await connector.query(
      `SELECT d.mes
       FROM detalle_pago_mensualidad d
       INNER JOIN pagos_mensualidades p ON p.id_pago_mensualidad = d.id_pago_mensualidad
       WHERE d.id_inscripcion = ? AND p.id_ciclo = ? AND p.estado = 1`,
      [idInscripcion, idCiclo],
    );
    const pagados = new Set<number>(filasPagados.map((f: any) => f.mes));

    return todosLosMeses.filter((m) => !pagados.has(m.mes));
  }

  async obtenerControlMensualidades(
    idCiclo: number,
    mes: number,
    idGrado: number | null,
    idGradoSeccion: number | null,
  ): Promise<ControlMensualidadFila[]> {
    const condiciones = ['gs.id_ciclo = ?', 'i.estado = 1', 'a.estado = 1'];
    const parametros: any[] = [idCiclo];
    if (idGrado) {
      condiciones.push('g.id_grado = ?');
      parametros.push(idGrado);
    }
    if (idGradoSeccion) {
      condiciones.push('i.id_grado_seccion = ?');
      parametros.push(idGradoSeccion);
    }

    const query = `SELECT i.id_inscripcion, i.id_alumno,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      g.id_grado, CONCAT(g.nombre, ' ', n.nombre) AS grado,
      s.id_seccion, s.nombre AS seccion,
      CASE WHEN pm.id_pago_mensualidad IS NULL THEN 'pendiente' ELSE 'pagado' END AS estado,
      dm.monto_pagado,
      pm.fecha,
      (SELECT COUNT(*)
       FROM detalle_pago_mensualidad d2
       INNER JOIN pagos_mensualidades p2 ON p2.id_pago_mensualidad = d2.id_pago_mensualidad
       WHERE d2.id_inscripcion = i.id_inscripcion AND p2.id_ciclo = ? AND p2.estado = 1) AS meses_pagados
      FROM inscripciones i
      INNER JOIN alumnos a ON a.id_alumno = i.id_alumno
      INNER JOIN grado_seccion gs ON gs.id_grado_seccion = i.id_grado_seccion
      INNER JOIN grados g ON g.id_grado = gs.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      INNER JOIN secciones s ON s.id_seccion = gs.id_seccion
      LEFT JOIN detalle_pago_mensualidad dm ON dm.id_inscripcion = i.id_inscripcion AND dm.mes = ?
      LEFT JOIN pagos_mensualidades pm ON pm.id_pago_mensualidad = dm.id_pago_mensualidad AND pm.estado = 1
      WHERE ${condiciones.join(' AND ')}
      ORDER BY g.nombre, s.nombre, a.nombre, a.apellido`;

    const [rows]: any = await connector.query(query, [idCiclo, mes, ...parametros]);
    return rows;
  }

  async obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoMensualidadConDetalle[]> {
    const queryCabecera = `${QUERY_CABECERA}
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha BETWEEN ? AND ?
      ORDER BY p.fecha ASC, p.id_pago_mensualidad ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, fechaInicio, fechaFin]);
    if (cabeceras.length === 0) {
      return [];
    }

    const idsPago = cabeceras.map((cabecera: PagoMensualidad) => cabecera.id_pago_mensualidad);
    const queryDetalle = `SELECT d.id_detalle, d.id_pago_mensualidad, d.id_alumno, d.id_inscripcion,
      d.mes, c.anio AS anio, d.monto_pagado,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      CONCAT(g.nombre, ' ', n.nombre) AS grado, s.nombre AS seccion
      FROM detalle_pago_mensualidad d
      INNER JOIN pagos_mensualidades pm ON pm.id_pago_mensualidad = d.id_pago_mensualidad
      INNER JOIN ciclo_escolar c ON c.id_ciclo = pm.id_ciclo
      INNER JOIN alumnos a ON a.id_alumno = d.id_alumno
      INNER JOIN inscripciones i ON i.id_inscripcion = d.id_inscripcion
      INNER JOIN grado_seccion gs ON gs.id_grado_seccion = i.id_grado_seccion
      INNER JOIN secciones s ON s.id_seccion = gs.id_seccion
      INNER JOIN grados g ON g.id_grado = gs.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE d.id_pago_mensualidad IN (?)`;
    const [detalle]: any = await connector.query(queryDetalle, [idsPago]);

    const detallePorPago = new Map<number, DetallePagoMensualidad[]>();
    for (const linea of detalle as DetallePagoMensualidad[]) {
      const idPago = linea.id_pago_mensualidad as number;
      const lineasDelPago = detallePorPago.get(idPago) ?? [];
      lineasDelPago.push(linea);
      detallePorPago.set(idPago, lineasDelPago);
    }

    return cabeceras.map((cabecera: PagoMensualidad) => ({
      ...cabecera,
      detalle: detallePorPago.get(cabecera.id_pago_mensualidad as number) ?? [],
    }));
  }

  async obtenerPagosPorInscripcionYCiclo(idInscripcion: number, idCiclo: number): Promise<PagoMensualidadDeMes[]> {
    const query = `SELECT d.mes, d.monto_pagado, pm.fecha, pm.numero_comprobante
      FROM detalle_pago_mensualidad d
      INNER JOIN pagos_mensualidades pm ON pm.id_pago_mensualidad = d.id_pago_mensualidad
      WHERE d.id_inscripcion = ? AND pm.id_ciclo = ? AND pm.estado = 1`;
    const [rows]: any = await connector.query(query, [idInscripcion, idCiclo]);
    return rows;
  }
}
