import {
  AlumnosPorNivel,
  DashboardRepository,
  FechaActual,
  IngresoEgresoPorMes,
  PagoDelDia,
  RangoCiclo,
  ResumenMes,
} from '../../dashboard.repository';
import connector from '../../../../common/persistence/persistence.mysql';
import { mesesDelCiclo } from '../../../../common/utils/mesesDelCiclo';

export class DashboardRepositoryMySQL implements DashboardRepository {
  async obtenerRangoCiclo(idCiclo: number): Promise<RangoCiclo | null> {
    const [rows]: any = await connector.query(
      `SELECT DATE_FORMAT(fecha_inicio, '%Y-%m-%d') AS fecha_inicio,
        DATE_FORMAT(fecha_fin, '%Y-%m-%d') AS fecha_fin
       FROM ciclo_escolar WHERE id_ciclo = ?`,
      [idCiclo],
    );
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RangoCiclo;
  }

  // CURDATE() del servidor de BD, no `new Date()` del backend (mismo motivo que
  // ActividadRepositoryMySQL.sincronizarFinalizadas).
  async obtenerFechaActual(): Promise<FechaActual> {
    const [rows]: any = await connector.query('SELECT MONTH(CURDATE()) AS mes, YEAR(CURDATE()) AS anio');
    return { mes: Number(rows[0].mes), anio: Number(rows[0].anio) };
  }

  // Ingresos: mismas 5 tablas que alimentan el reporte de Balance Financiero
  // (mensualidades, inscripciones, uniformes, libros, actividades). Egresos: planilla
  // (sueldos líquidos) + egresos operativos. Aquí van agrupadas por mes en vez de por
  // concepto, para el gráfico "Ingresos vs Egresos" del Dashboard.
  async obtenerIngresosEgresosPorMes(idCiclo: number): Promise<IngresoEgresoPorMes[]> {
    const rango = await this.obtenerRangoCiclo(idCiclo);
    if (!rango) {
      return [];
    }
    const meses = mesesDelCiclo(rango.fecha_inicio, rango.fecha_fin);

    const [filasIngreso]: any = await connector.query(
      `SELECT YEAR(fecha) AS anio, MONTH(fecha) AS mes, SUM(total) AS total FROM (
         SELECT fecha, total FROM pagos_mensualidades WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pago_inscripciones WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pagos_uniformes WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pagos_libros WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pagos_actividades WHERE estado = 1 AND id_ciclo = ?
       ) t GROUP BY YEAR(fecha), MONTH(fecha)`,
      [idCiclo, idCiclo, idCiclo, idCiclo, idCiclo],
    );

    const [filasEgreso]: any = await connector.query(
      `SELECT YEAR(fecha) AS anio, MONTH(fecha) AS mes, SUM(monto) AS total FROM (
         SELECT p.fecha_pago AS fecha, dp.salario_liquido AS monto
         FROM planillas p
         INNER JOIN detalle_planilla dp ON dp.id_planilla = p.id_planilla
         WHERE p.estado = 1 AND p.id_ciclo = ?
         UNION ALL
         SELECT fecha, monto FROM egresos WHERE estado = 1 AND id_ciclo = ?
       ) t GROUP BY YEAR(fecha), MONTH(fecha)`,
      [idCiclo, idCiclo],
    );

    // Tabla de búsqueda "año-mes" -> total, para no recorrer el arreglo de la BD una
    // vez por cada mes del ciclo al armar el resultado final más abajo.
    const totalesIngresoPorMes = new Map<string, number>();
    for (const fila of filasIngreso as any[]) {
      totalesIngresoPorMes.set(`${fila.anio}-${fila.mes}`, Number(fila.total));
    }
    const totalesEgresoPorMes = new Map<string, number>();
    for (const fila of filasEgreso as any[]) {
      totalesEgresoPorMes.set(`${fila.anio}-${fila.mes}`, Number(fila.total));
    }

    // Además de los meses del ciclo, se incluyen los meses reales con movimientos aunque
    // caigan fuera de él: el colegio puede cobrar en diciembre del año anterior para el
    // ciclo siguiente (la fecha del pago es la real; el mes pagado se guarda aparte en el
    // detalle de la mensualidad). Sin esto esos ingresos no aparecerían en la serie.
    const mesesPorClave = new Map(meses.map((m) => [`${m.anio}-${m.mes}`, m]));
    for (const clave of [...totalesIngresoPorMes.keys(), ...totalesEgresoPorMes.keys()]) {
      if (!mesesPorClave.has(clave)) {
        const [anioTexto, mesTexto] = clave.split('-');
        mesesPorClave.set(clave, { mes: Number(mesTexto), anio: Number(anioTexto) });
      }
    }
    const mesesConMovimientos = [...mesesPorClave.values()].sort((a, b) => a.anio - b.anio || a.mes - b.mes);

    return mesesConMovimientos.map((m) => ({
      mes: m.mes,
      anio: m.anio,
      ingresos: totalesIngresoPorMes.get(`${m.anio}-${m.mes}`) ?? 0,
      egresos: totalesEgresoPorMes.get(`${m.anio}-${m.mes}`) ?? 0,
    }));
  }

  // Mismas tablas y filtros que obtenerIngresosEgresosPorMes, pero para un solo mes. Se
  // filtra por id_ciclo + año + mes: un ciclo puede tener movimientos de dos años (cobros
  // de diciembre del año anterior), así que MONTH(fecha) solo mezclaría ambos diciembres.
  async obtenerResumenDeMes(idCiclo: number, mes: number, anio: number): Promise<ResumenMes> {
    const [filasIngreso]: any = await connector.query(
      `SELECT COALESCE(SUM(total), 0) AS total FROM (
         SELECT fecha, total FROM pagos_mensualidades WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pago_inscripciones WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pagos_uniformes WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pagos_libros WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha, total FROM pagos_actividades WHERE estado = 1 AND id_ciclo = ?
       ) t WHERE YEAR(fecha) = ? AND MONTH(fecha) = ?`,
      [idCiclo, idCiclo, idCiclo, idCiclo, idCiclo, anio, mes],
    );

    const [filasEgreso]: any = await connector.query(
      `SELECT COALESCE(SUM(monto), 0) AS total FROM (
         SELECT p.fecha_pago AS fecha, dp.salario_liquido AS monto
         FROM planillas p
         INNER JOIN detalle_planilla dp ON dp.id_planilla = p.id_planilla
         WHERE p.estado = 1 AND p.id_ciclo = ?
         UNION ALL
         SELECT fecha, monto FROM egresos WHERE estado = 1 AND id_ciclo = ?
       ) t WHERE YEAR(fecha) = ? AND MONTH(fecha) = ?`,
      [idCiclo, idCiclo, anio, mes],
    );

    return { mes, anio, ingresos: Number(filasIngreso[0].total), egresos: Number(filasEgreso[0].total) };
  }

  async obtenerAlumnosPorNivel(idCiclo: number): Promise<AlumnosPorNivel[]> {
    const query = `SELECT ne.nombre AS nivel, COUNT(*) AS cantidad
      FROM inscripciones i
      INNER JOIN grado_seccion gs ON gs.id_grado_seccion = i.id_grado_seccion
      INNER JOIN grados g ON g.id_grado = gs.id_grado
      INNER JOIN nivel_educativo ne ON ne.id_nivel = g.id_nivel
      WHERE gs.id_ciclo = ? AND i.estado = 1
      GROUP BY ne.id_nivel, ne.nombre`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return (rows as any[]).map((fila) => ({ nivel: fila.nivel, cantidad: Number(fila.cantidad) }));
  }

  // Un pago de hoy por cada tabla de pago (mensualidades, inscripciones, uniformes,
  // libros, actividades), para el listado rápido "Pagos de Hoy" del Dashboard.
  async obtenerPagosDelDia(idCiclo: number): Promise<PagoDelDia[]> {
    const query = `
      SELECT 'Mensualidad' AS concepto, CONCAT(e.nombre, ' ', e.apellido) AS encargado, p.total AS monto
      FROM pagos_mensualidades p INNER JOIN encargados e ON e.id_encargado = p.id_encargado
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha = CURDATE()
      UNION ALL
      SELECT 'Inscripción', CONCAT(e.nombre, ' ', e.apellido), p.total
      FROM pago_inscripciones p INNER JOIN encargados e ON e.id_encargado = p.id_encargado
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha = CURDATE()
      UNION ALL
      SELECT 'Uniforme', CONCAT(e.nombre, ' ', e.apellido), p.total
      FROM pagos_uniformes p INNER JOIN encargados e ON e.id_encargado = p.id_encargado
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha = CURDATE()
      UNION ALL
      SELECT 'Libros', CONCAT(e.nombre, ' ', e.apellido), p.total
      FROM pagos_libros p INNER JOIN encargados e ON e.id_encargado = p.id_encargado
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha = CURDATE()
      UNION ALL
      SELECT 'Actividad', CONCAT(e.nombre, ' ', e.apellido), p.total
      FROM pagos_actividades p INNER JOIN encargados e ON e.id_encargado = p.id_encargado
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.fecha = CURDATE()
      ORDER BY concepto`;
    const [rows]: any = await connector.query(query, [idCiclo, idCiclo, idCiclo, idCiclo, idCiclo]);
    return (rows as any[]).map((fila) => ({
      concepto: fila.concepto,
      encargado: fila.encargado,
      monto: Number(fila.monto),
    }));
  }
}
