import { CicloEscolarRepository } from '../../cicloEscolar.repository';
import { CicloEscolar } from '../../domain/cicloEscolar';
import { HistorialAnulacionCiclo } from '../../domain/historialAnulacionCiclo';
import {
  CambioFechaFinCiclo,
  HistorialFechaFinCiclo,
  UltimoMovimientoCiclo,
} from '../../domain/historialFechaFinCiclo';
import connector from '../../../../common/persistence/persistence.mysql';

// Tablas con id_ciclo y la condición que define un registro "vigente" (no anulado) en
// cada una: cada módulo marca la anulación distinto (boolean estado, ENUM o `activo`).
// Un registro anulado no cuenta: no impide anular el ciclo. Las tablas de respaldo
// (*_backup_*) y la configuración sin estado (descuento_inscripcion y su historial) no
// se incluyen: no hay forma de "anularlas" para liberar el candado.
const TABLAS_CON_REGISTROS_VIGENTES: { modulo: string; tabla: string; condicion: string }[] = [
  { modulo: 'Pagos de mensualidades', tabla: 'pagos_mensualidades', condicion: 'estado = 1' },
  { modulo: 'Pagos de inscripciones', tabla: 'pago_inscripciones', condicion: 'estado = 1' },
  { modulo: 'Pagos de libros', tabla: 'pagos_libros', condicion: 'estado = 1' },
  { modulo: 'Pagos de uniformes', tabla: 'pagos_uniformes', condicion: 'estado = 1' },
  { modulo: 'Pagos de actividades', tabla: 'pagos_actividades', condicion: 'estado = 1' },
  { modulo: 'Egresos', tabla: 'egresos', condicion: 'estado = 1' },
  { modulo: 'Planillas de salarios', tabla: 'planillas', condicion: 'estado = 1' },
  { modulo: 'Adelantos', tabla: 'adelantos', condicion: "estado != 'anulado'" },
  { modulo: 'Actividades', tabla: 'actividades', condicion: "estado != 'anulada'" },
  { modulo: 'Suspensiones', tabla: 'suspensiones', condicion: "estado != 'anulada'" },
  { modulo: 'Recepción de estudiantes', tabla: 'recepcion_semanal', condicion: "estado != 'anulado'" },
  { modulo: 'Recepción de documentos', tabla: 'recepcion_documentos', condicion: 'activo = 1' },
  { modulo: 'Entrega de documentos', tabla: 'entrega_documentos', condicion: 'activo = 1' },
  { modulo: 'Precios de inscripción', tabla: 'precios_inscripcion', condicion: 'estado = 1' },
  { modulo: 'Grados y secciones del ciclo', tabla: 'grado_seccion', condicion: 'estado = 1' },
];

export class CicloEscolarRepositoryMySQL implements CicloEscolarRepository {
  async crear(ciclo: CicloEscolar): Promise<number> {
    const query =
      'insert into ciclo_escolar (anio, descripcion, fecha_inicio, fecha_fin) values (?, ?, ?, ?)';
    const values = [ciclo.anio, ciclo.descripcion ?? null, ciclo.fecha_inicio, ciclo.fecha_fin];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async obtenerCiclos(): Promise<CicloEscolar[]> {
    const query = `SELECT id_ciclo, anio, descripcion, fecha_inicio, fecha_fin, estado
      FROM ciclo_escolar WHERE estado != 'anulado'`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTodosCiclos(): Promise<CicloEscolar[]> {
    const query = `SELECT id_ciclo, anio, descripcion, fecha_inicio, fecha_fin, estado
      FROM ciclo_escolar`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCicloPorId(id: number): Promise<CicloEscolar | null> {
    const query = `SELECT id_ciclo, anio, descripcion, fecha_inicio, fecha_fin, estado
      FROM ciclo_escolar WHERE id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as CicloEscolar;
  }
  async existeCicloNoAnuladoPorAnio(anio: number): Promise<boolean> {
    const query = "select 1 from ciclo_escolar where anio = ? and estado != 'anulado' limit 1";
    const [rows]: any = await connector.query(query, [anio]);
    return rows.length > 0;
  }
  // Solo se actualizan descripción y fecha de fin: el año y la fecha de inicio son
  // inmutables para no alterar la trazabilidad (ver cicloEscolar.service.ts ->
  // actualizarCiclo). Si cambia la fecha de fin, el cambio y su bitácora van en una
  // transacción (mismo patrón que actividad.repository.mysql.ts -> actualizarActividad).
  async actualizarCiclo(
    id: number,
    ciclo: CicloEscolar,
    cambioFechaFin?: CambioFechaFinCiclo,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      await conexion.query('update ciclo_escolar set descripcion = ?, fecha_fin = ? where id_ciclo = ?', [
        ciclo.descripcion ?? null,
        ciclo.fecha_fin,
        id,
      ]);

      if (cambioFechaFin) {
        await conexion.query(
          `insert into historial_fecha_fin_ciclos
            (id_ciclo, id_usuario, fecha_fin_anterior, fecha_fin_nueva, motivo, fecha_modificacion)
            values (?, ?, ?, ?, ?, NOW())`,
          [
            id,
            cambioFechaFin.idUsuario,
            cambioFechaFin.fechaFinAnterior,
            cambioFechaFin.fechaFinNueva,
            cambioFechaFin.motivo,
          ],
        );
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  // Último movimiento vigente del ciclo: fecha más tardía entre pagos, egresos y
  // planillas, y mes más alto de mensualidad ya pagado. Mismas tablas y filtros que el
  // Dashboard (ver dashboard.repository.mysql.ts -> obtenerIngresosEgresosPorMes).
  async obtenerUltimoMovimiento(id: number): Promise<UltimoMovimientoCiclo> {
    const [filasFecha]: any = await connector.query(
      `SELECT DATE_FORMAT(MAX(fecha), '%Y-%m-%d') AS ultima_fecha FROM (
         SELECT fecha FROM pagos_mensualidades WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha FROM pago_inscripciones WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha FROM pagos_uniformes WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha FROM pagos_libros WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha FROM pagos_actividades WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha FROM egresos WHERE estado = 1 AND id_ciclo = ?
         UNION ALL
         SELECT fecha_pago FROM planillas WHERE estado = 1 AND id_ciclo = ?
       ) t`,
      [id, id, id, id, id, id, id],
    );
    const [filasMes]: any = await connector.query(
      `SELECT MAX(d.mes) AS ultimo_mes
       FROM detalle_pago_mensualidad d
       INNER JOIN pagos_mensualidades pm ON pm.id_pago_mensualidad = d.id_pago_mensualidad
       WHERE pm.estado = 1 AND pm.id_ciclo = ?`,
      [id],
    );
    return {
      ultimaFecha: filasFecha[0].ultima_fecha ?? null,
      ultimoMesPagado: filasMes[0].ultimo_mes === null ? null : Number(filasMes[0].ultimo_mes),
    };
  }
  async obtenerHistorialFechaFin(idCiclo: number): Promise<HistorialFechaFinCiclo[]> {
    // DATE_FORMAT en vez de devolver las columnas de fecha tal cual: mismo motivo de zona
    // horaria que obtenerHistorialAnulacion (más abajo).
    const query = `SELECT h.id_historial, h.id_ciclo, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      DATE_FORMAT(h.fecha_fin_anterior, '%Y-%m-%d') AS fecha_fin_anterior,
      DATE_FORMAT(h.fecha_fin_nueva, '%Y-%m-%d') AS fecha_fin_nueva,
      h.motivo, DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_fecha_fin_ciclos h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_ciclo = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async cerrarCiclo(id: number): Promise<void> {
    const query = "update ciclo_escolar set estado = 'cerrado' where id_ciclo = ?";
    await connector.query(query, [id]);
  }
  async reabrirCiclo(id: number): Promise<void> {
    const query = "update ciclo_escolar set estado = 'activo' where id_ciclo = ?";
    await connector.query(query, [id]);
  }
  async cerrarTodosMenos(id: number | null): Promise<void> {
    if (id === null) {
      const query = "update ciclo_escolar set estado = 'cerrado' where estado = 'activo'";
      await connector.query(query);
      return;
    }
    const query =
      "update ciclo_escolar set estado = 'cerrado' where estado = 'activo' and id_ciclo != ?";
    await connector.query(query, [id]);
  }
  async obtenerModulosConRegistrosVigentes(id: number): Promise<string[]> {
    // Una sola consulta con UNION ALL en vez de una por tabla; los nombres de tabla y
    // condiciones salen de la lista constante de arriba, nunca de la entrada del usuario.
    // Cada parte lleva LIMIT 1 (entre paréntesis, si no el LIMIT aplicaría a todo el
    // UNION): el motor se detiene al hallar el primer registro vigente en vez de contarlos.
    const query = TABLAS_CON_REGISTROS_VIGENTES.map(
      ({ modulo, tabla, condicion }) =>
        `(SELECT '${modulo}' AS modulo FROM ${tabla} WHERE id_ciclo = ? AND ${condicion} LIMIT 1)`,
    ).join(' UNION ALL ');
    const valores = TABLAS_CON_REGISTROS_VIGENTES.map(() => id);
    const [rows]: any = await connector.query(query, valores);
    return rows.map((fila: any) => fila.modulo);
  }
  // Igual que adelanto.repository.mysql.ts -> anular: transacción que deja el estado y
  // la bitácora consistentes (o ninguno de los dos si algo falla).
  async anular(id: number, idUsuario: number, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      await conexion.query("update ciclo_escolar set estado = 'anulado' where id_ciclo = ?", [id]);

      await conexion.query(
        `insert into historial_anulaciones_ciclos (id_ciclo, id_usuario, motivo, fecha_anulacion)
          values (?, ?, ?, NOW())`,
        [id, idUsuario, motivo],
      );

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async obtenerHistorialAnulacion(idCiclo: number): Promise<HistorialAnulacionCiclo[]> {
    // DATE_FORMAT en vez de devolver la columna DATETIME tal cual: mismo motivo de zona
    // horaria que adelanto.repository.mysql.ts -> obtenerHistorialAnulacion.
    const query = `SELECT h.id_historial, h.id_ciclo, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.motivo, DATE_FORMAT(h.fecha_anulacion, '%Y-%m-%d %H:%i:%s') AS fecha_anulacion
      FROM historial_anulaciones_ciclos h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_ciclo = ?
      ORDER BY h.fecha_anulacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
}
