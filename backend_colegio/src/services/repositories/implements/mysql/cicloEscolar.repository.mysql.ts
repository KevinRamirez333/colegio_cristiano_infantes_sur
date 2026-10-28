import { CicloEscolarRepository } from '../../cicloEscolar.repository';
import { CicloEscolar } from '../../domain/cicloEscolar';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import { HistorialFechaFinCiclo, UltimoMovimientoCiclo } from '../../domain/historialFechaFinCiclo';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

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

// Solo puede haber un ciclo activo: al crear un ciclo o reabrir otro, el que estaba activo se
// cierra solo. Cada ciclo cerrado así deja su propia entrada en la bitácora (el historial de
// ese ciclo tiene que mostrar el cierre), con la causa en la descripción y el mismo motivo de
// la acción que lo provocó (null al crear, porque ahí no se pide motivo).
async function cerrarCiclosActivosAutomaticamente(
  conexion: PoolConnection,
  idCicloExcluido: number,
  infoAutor: InfoAutorBitacora,
  motivo: string | null,
  causa: string,
): Promise<void> {
  const [activos]: any = await conexion.query(
    "select id_ciclo, anio from ciclo_escolar where estado = 'activo' and id_ciclo != ? for update",
    [idCicloExcluido],
  );
  for (const ciclo of activos) {
    await conexion.query("update ciclo_escolar set estado = 'cerrado' where id_ciclo = ?", [ciclo.id_ciclo]);
    await registrarBitacoraEnTransaccion(conexion, {
      ...infoAutor,
      tabla_afectada: TABLAS_BITACORA.CICLO_ESCOLAR,
      registro_id: ciclo.id_ciclo,
      descripcion_resumen: `Ciclo ${ciclo.anio} (cerrado automáticamente ${causa})`,
      proceso: PROCESOS_BITACORA.CICLO_ESCOLAR,
      accion: 'UPDATE',
      motivo,
      datos_anteriores: { estado: 'activo' },
      datos_nuevos: { estado: 'cerrado' },
    });
  }
}

export class CicloEscolarRepositoryMySQL implements CicloEscolarRepository {
  async crear(ciclo: CicloEscolar, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      // 0 no es un id válido: no excluye ningún ciclo, se cierran todos los activos.
      await cerrarCiclosActivosAutomaticamente(conexion, 0, infoAutor, null, `al crear el ciclo ${ciclo.anio}`);

      const query =
        'insert into ciclo_escolar (anio, descripcion, fecha_inicio, fecha_fin) values (?, ?, ?, ?)';
      const values = [ciclo.anio, ciclo.descripcion ?? null, ciclo.fecha_inicio, ciclo.fecha_fin];
      const [result]: any = await conexion.query(query, values);
      const id = result.insertId as number;

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CICLO_ESCOLAR,
        registro_id: id,
        descripcion_resumen: `Ciclo ${ciclo.anio}`,
        proceso: PROCESOS_BITACORA.CICLO_ESCOLAR,
        accion: 'INSERT',
        datos_nuevos: {
          anio: ciclo.anio,
          descripcion: ciclo.descripcion ?? null,
          fecha_inicio: ciclo.fecha_inicio,
          fecha_fin: ciclo.fecha_fin,
        },
      });
      return id;
    });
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
  // actualizarCiclo). Audita solo los campos que cambiaron (descripción y/o fecha de fin) en
  // una fila UPDATE de la bitácora, dentro de la misma transacción. Si cambia la fecha de
  // fin el motivo es obligatorio; si solo cambia la descripción, no.
  async actualizarCiclo(
    id: number,
    ciclo: CicloEscolar,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      // Fecha de fin leída con DATE_FORMAT para compararla como texto 'YYYY-MM-DD' sin
      // corrimiento de zona horaria.
      const [filas]: any = await conexion.query(
        `select anio, descripcion, DATE_FORMAT(fecha_fin, '%Y-%m-%d') as fecha_fin
         from ciclo_escolar where id_ciclo = ? for update`,
        [id],
      );
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { descripcion: filas[0].descripcion, fecha_fin: filas[0].fecha_fin },
        { descripcion: ciclo.descripcion ?? null, fecha_fin: ciclo.fecha_fin },
      );

      if ('fecha_fin' in datosNuevos && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo del cambio de la fecha de fin');
      }

      await conexion.query('update ciclo_escolar set descripcion = ?, fecha_fin = ? where id_ciclo = ?', [
        ciclo.descripcion ?? null,
        ciclo.fecha_fin,
        id,
      ]);

      if (huboCambios) {
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.CICLO_ESCOLAR,
          registro_id: id,
          descripcion_resumen: `Ciclo ${filas[0].anio}`,
          proceso: PROCESOS_BITACORA.CICLO_ESCOLAR,
          accion: 'UPDATE',
          motivo,
          datos_anteriores: datosAnteriores,
          datos_nuevos: datosNuevos,
        });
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
    // Lee de la bitácora solo los UPDATE de este ciclo que tocaron la fecha de fin (otros
    // cambios, como la descripción, no aparecen aquí). Las fechas ya se guardaron como texto
    // 'YYYY-MM-DD'; la fecha de modificación sale con DATE_FORMAT para evitar corrimientos.
    const query = `SELECT h.id_bitacora AS id_historial, h.registro_id AS id_ciclo, h.id_usuario,
      COALESCE(CONCAT(emp.nombre, ' ', emp.apellido), u.nombre_usuario) AS usuario,
      JSON_UNQUOTE(JSON_EXTRACT(h.datos_anteriores, '$.fecha_fin')) AS fecha_fin_anterior,
      JSON_UNQUOTE(JSON_EXTRACT(h.datos_nuevos, '$.fecha_fin')) AS fecha_fin_nueva,
      h.motivo, DATE_FORMAT(h.creado_en, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM bitacora h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      LEFT JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.tabla_afectada = ? AND h.registro_id = ? AND h.accion = 'UPDATE'
        AND JSON_CONTAINS_PATH(h.datos_nuevos, 'one', '$.fecha_fin')
      ORDER BY h.creado_en DESC, h.id_bitacora DESC`;
    const [rows]: any = await connector.query(query, [TABLAS_BITACORA.CICLO_ESCOLAR, String(idCiclo)]);
    return rows;
  }
  async cerrarCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [filas]: any = await conexion.query(
        'select anio, estado from ciclo_escolar where id_ciclo = ? for update',
        [id],
      );
      // Si ya está cerrado no hay nada que cambiar ni que registrar.
      if (filas[0].estado === 'cerrado') {
        return;
      }
      await conexion.query("update ciclo_escolar set estado = 'cerrado' where id_ciclo = ?", [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CICLO_ESCOLAR,
        registro_id: id,
        descripcion_resumen: `Ciclo ${filas[0].anio}`,
        proceso: PROCESOS_BITACORA.CICLO_ESCOLAR,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: filas[0].estado },
        datos_nuevos: { estado: 'cerrado' },
      });
    });
  }
  async reabrirCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [filas]: any = await conexion.query(
        'select anio, estado from ciclo_escolar where id_ciclo = ? for update',
        [id],
      );
      // Si ya está activo no hay nada que cambiar ni que registrar.
      if (filas[0].estado === 'activo') {
        return;
      }
      await cerrarCiclosActivosAutomaticamente(
        conexion,
        id,
        infoAutor,
        motivo,
        `al reabrir el ciclo ${filas[0].anio}`,
      );
      await conexion.query("update ciclo_escolar set estado = 'activo' where id_ciclo = ?", [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CICLO_ESCOLAR,
        registro_id: id,
        descripcion_resumen: `Ciclo ${filas[0].anio}`,
        proceso: PROCESOS_BITACORA.CICLO_ESCOLAR,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: filas[0].estado },
        datos_nuevos: { estado: 'activo' },
      });
    });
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
  async anular(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query('select anio, estado from ciclo_escolar where id_ciclo = ? for update', [
        id,
      ]);

      await conexion.query("update ciclo_escolar set estado = 'anulado' where id_ciclo = ?", [id]);

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CICLO_ESCOLAR,
        registro_id: id,
        descripcion_resumen: `Ciclo ${filas[0].anio}`,
        proceso: PROCESOS_BITACORA.CICLO_ESCOLAR,
        accion: 'ANULACION',
        motivo,
        datos_anteriores: { estado: filas[0].estado },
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
  async obtenerHistorialAnulacion(idCiclo: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.CICLO_ESCOLAR, idCiclo);
  }
}
