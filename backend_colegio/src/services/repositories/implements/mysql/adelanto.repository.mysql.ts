import { AdelantoRepository, DatosEditablesAdelanto } from '../../adelanto.repository';
import { Adelanto } from '../../domain/adelanto';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

// Una sola definición del texto de la bitácora para que la creación, la edición y la
// anulación del mismo adelanto se lean igual. Ej.: "Adelanto de Juan Pérez - Q500.00".
function describirAdelanto(nombre: string, apellido: string, montoTotal: number | string): string {
  return `Adelanto de ${nombre} ${apellido} - Q${Number(montoTotal).toFixed(2)}`;
}

export class AdelantoRepositoryMySQL implements AdelantoRepository {
  // `motivoBitacora` solo viene cuando la fecha del adelanto no es la de hoy (el servicio lo
  // exige): queda guardado junto a la entrada de la creación.
  async crear(adelanto: Adelanto, infoAutor: InfoAutorBitacora, motivoBitacora: string | null): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const query = `insert into adelantos
        (id_empleado, id_ciclo, fecha, monto_total, saldo_pendiente, motivo)
        values (?, ?, ?, ?, ?, ?)`;
      const values = [
        adelanto.id_empleado,
        adelanto.id_ciclo,
        adelanto.fecha,
        adelanto.monto_total,
        adelanto.monto_total,
        adelanto.motivo,
      ];
      const [result]: any = await conexion.query(query, values);
      const id = result.insertId as number;

      const [filas]: any = await conexion.query(
        'select nombre, apellido from empleados where id_empleado = ?',
        [adelanto.id_empleado],
      );
      const { nombre, apellido } = filas[0];

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ADELANTOS,
        registro_id: id,
        descripcion_resumen: describirAdelanto(nombre, apellido, adelanto.monto_total),
        proceso: PROCESOS_BITACORA.ADELANTOS,
        accion: 'INSERT',
        motivo: motivoBitacora,
        datos_nuevos: {
          empleado: `${nombre} ${apellido}`,
          fecha: adelanto.fecha,
          monto_total: Number(adelanto.monto_total),
          motivo_del_adelanto: adelanto.motivo,
        },
      });
      return id;
    });
  }
  async obtenerAdelantosPorCiclo(idCiclo: number): Promise<Adelanto[]> {
    const query = `SELECT
      a.id_adelanto, a.id_empleado, a.id_ciclo, a.fecha, a.monto_total, a.saldo_pendiente, a.estado, a.motivo,
      e.nombre, e.apellido
      FROM adelantos a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerAdelantoPorId(id: number): Promise<Adelanto | null> {
    const query = `SELECT
      a.id_adelanto, a.id_empleado, a.id_ciclo, a.fecha, a.monto_total, a.saldo_pendiente, a.estado, a.motivo,
      e.nombre, e.apellido
      FROM adelantos a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.id_adelanto = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Adelanto;
  }
  async obtenerPendientesPorEmpleado(idEmpleado: number): Promise<Adelanto[]> {
    const query = `SELECT id_adelanto, id_empleado, id_ciclo, fecha, monto_total, saldo_pendiente, estado
      FROM adelantos
      WHERE id_empleado = ? AND estado = 'pendiente'
      ORDER BY fecha ASC`;
    const [rows]: any = await connector.query(query, [idEmpleado]);
    return rows;
  }
  async obtenerSaldoPendienteTotalPorEmpleado(
    idEmpleado: number,
    excluirId?: number,
  ): Promise<number> {
    const query = excluirId
      ? `SELECT COALESCE(SUM(saldo_pendiente), 0) AS total FROM adelantos
         WHERE id_empleado = ? AND estado = 'pendiente' AND id_adelanto != ?`
      : `SELECT COALESCE(SUM(saldo_pendiente), 0) AS total FROM adelantos
         WHERE id_empleado = ? AND estado = 'pendiente'`;
    const values = excluirId ? [idEmpleado, excluirId] : [idEmpleado];
    const [rows]: any = await connector.query(query, values);
    return Number(rows[0].total);
  }
  // Solo se editan el monto y la razón del adelanto: el empleado y la fecha no cambian (si el
  // empleado está mal se anula y se crea otro). El servicio ya validó que no tiene abonos,
  // por eso el saldo pendiente vuelve a ser igual al nuevo monto.
  async actualizar(
    id: number,
    datos: DatosEditablesAdelanto,
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [filas]: any = await conexion.query(
        `select a.monto_total, a.motivo, e.nombre, e.apellido
         from adelantos a
         inner join empleados e on e.id_empleado = a.id_empleado
         where a.id_adelanto = ? for update`,
        [id],
      );
      if (filas.length === 0) {
        throw new Error('Adelanto no encontrado');
      }
      const actual = filas[0];

      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { monto_total: Number(actual.monto_total), motivo_del_adelanto: actual.motivo },
        { monto_total: Number(datos.monto_total), motivo_del_adelanto: datos.motivo },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }

      await conexion.query(
        'update adelantos set monto_total = ?, saldo_pendiente = ?, motivo = ? where id_adelanto = ?',
        [datos.monto_total, datos.monto_total, datos.motivo, id],
      );

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ADELANTOS,
        registro_id: id,
        descripcion_resumen: describirAdelanto(actual.nombre, actual.apellido, actual.monto_total),
        proceso: PROCESOS_BITACORA.ADELANTOS,
        accion: 'UPDATE',
        motivo: motivoBitacora,
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async actualizarSaldo(
    id: number,
    nuevoSaldo: number,
    nuevoEstado: 'pendiente' | 'descontado',
  ): Promise<void> {
    const query = 'update adelantos set saldo_pendiente = ?, estado = ? where id_adelanto = ?';
    await connector.query(query, [nuevoSaldo, nuevoEstado, id]);
  }
  // Transacción que deja el estado y la bitácora consistentes (o ninguno de los dos si algo
  // falla). La fecha de la anulación la sella la BD al insertar en la bitácora.
  async anular(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        `select a.estado, a.monto_total, e.nombre, e.apellido
         from adelantos a
         inner join empleados e on e.id_empleado = a.id_empleado
         where a.id_adelanto = ? for update`,
        [id],
      );

      await conexion.query("update adelantos set estado = 'anulado' where id_adelanto = ?", [id]);

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ADELANTOS,
        registro_id: id,
        descripcion_resumen: describirAdelanto(filas[0].nombre, filas[0].apellido, filas[0].monto_total),
        proceso: PROCESOS_BITACORA.ADELANTOS,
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
  async obtenerHistorialAnulacion(idAdelanto: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.ADELANTOS, idAdelanto);
  }
  async obtenerAdelantosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<Adelanto[]> {
    const query = `SELECT
      a.id_adelanto, a.id_empleado, a.id_ciclo, a.fecha, a.monto_total, a.saldo_pendiente, a.estado, a.motivo,
      e.nombre, e.apellido
      FROM adelantos a
      INNER JOIN empleados e ON a.id_empleado = e.id_empleado
      WHERE a.estado IN ('pendiente', 'descontado') AND a.id_ciclo = ? AND a.fecha BETWEEN ? AND ?
      ORDER BY a.fecha ASC, a.id_adelanto ASC`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
