import { DescuentoInscripcionRepository } from '../../descuentoInscripcion.repository';
import { DescuentoInscripcion, HistorialDescuentoInscripcion } from '../../domain/descuentoInscripcion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';

export class DescuentoInscripcionRepositoryMySQL implements DescuentoInscripcionRepository {
  async obtenerPorCiclo(idCiclo: number): Promise<DescuentoInscripcion> {
    const query = 'select id_ciclo, fecha_limite, monto_descuento from descuento_inscripcion where id_ciclo = ?';
    const [rows]: any = await connector.query(query, [idCiclo]);
    if (rows.length === 0) {
      return { id_ciclo: idCiclo, fecha_limite: null, monto_descuento: 0, existe: false };
    }
    return { ...(rows[0] as DescuentoInscripcion), existe: true };
  }

  // Si ya existía una fila para ese ciclo, esto es una EDICIÓN: exige motivo y deja un UPDATE
  // en la bitácora. Si es la primera vez que se configura, se inserta y queda un INSERT.
  // La fila de la tabla se identifica por el ciclo (no tiene id propio): registro_id = id_ciclo.
  // A diferencia del resto de módulos, el UPDATE guarda SIEMPRE los dos campos (fecha límite
  // y monto), no solo el que cambió: el modal de historial muestra ambos en cada fila.
  async guardar(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      // DATE_FORMAT para comparar y guardar la fecha como 'YYYY-MM-DD' sin corrimiento de zona.
      const [filas]: any = await conexion.query(
        `select DATE_FORMAT(fecha_limite, '%Y-%m-%d') as fecha_limite, monto_descuento
         from descuento_inscripcion where id_ciclo = ? for update`,
        [idCiclo],
      );
      const [ciclos]: any = await conexion.query('select anio from ciclo_escolar where id_ciclo = ?', [idCiclo]);
      const descripcion = `Descuento de inscripción - Ciclo ${ciclos[0]?.anio}`;
      const fechaLimiteNueva = fechaLimite ? fechaLimite.slice(0, 10) : null;

      if (filas.length > 0) {
        if (!motivo?.trim()) {
          throw new Error('Debes indicar el motivo para modificar el descuento por pronto pago ya configurado');
        }
        const fechaLimiteAnterior: string | null = filas[0].fecha_limite;
        const montoAnterior = Number(filas[0].monto_descuento);
        await conexion.query(
          'update descuento_inscripcion set fecha_limite = ?, monto_descuento = ? where id_ciclo = ?',
          [fechaLimite, montoDescuento, idCiclo],
        );
        const huboCambios = fechaLimiteAnterior !== fechaLimiteNueva || montoAnterior !== montoDescuento;
        if (huboCambios) {
          await registrarBitacoraEnTransaccion(conexion, {
            ...infoAutor,
            tabla_afectada: TABLAS_BITACORA.DESCUENTO_INSCRIPCION,
            registro_id: idCiclo,
            descripcion_resumen: descripcion,
            proceso: PROCESOS_BITACORA.DESCUENTO_INSCRIPCION,
            accion: 'UPDATE',
            motivo,
            datos_anteriores: { fecha_limite: fechaLimiteAnterior, monto_descuento: montoAnterior },
            datos_nuevos: { fecha_limite: fechaLimiteNueva, monto_descuento: montoDescuento },
          });
        }
      } else {
        await conexion.query(
          'insert into descuento_inscripcion (id_ciclo, fecha_limite, monto_descuento) values (?, ?, ?)',
          [idCiclo, fechaLimite, montoDescuento],
        );
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.DESCUENTO_INSCRIPCION,
          registro_id: idCiclo,
          descripcion_resumen: descripcion,
          proceso: PROCESOS_BITACORA.DESCUENTO_INSCRIPCION,
          accion: 'INSERT',
          datos_nuevos: { fecha_limite: fechaLimiteNueva, monto_descuento: montoDescuento },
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

  async obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]> {
    // Lee de la bitácora los UPDATE de este ciclo. Un null guardado en el JSON sale de
    // JSON_UNQUOTE como el texto 'null', por eso el NULLIF en las fechas. Las fechas se
    // devuelven como texto 'YYYY-MM-DD' y la fecha de modificación con DATE_FORMAT para
    // evitar corrimientos de zona horaria.
    const query = `SELECT h.id_bitacora AS id_historial, h.registro_id AS id_ciclo, h.id_usuario,
      COALESCE(CONCAT(emp.nombre, ' ', emp.apellido), u.nombre_usuario) AS usuario,
      NULLIF(JSON_UNQUOTE(JSON_EXTRACT(h.datos_anteriores, '$.fecha_limite')), 'null') AS fecha_limite_anterior,
      CAST(JSON_UNQUOTE(JSON_EXTRACT(h.datos_anteriores, '$.monto_descuento')) AS DECIMAL(12,2)) AS monto_anterior,
      NULLIF(JSON_UNQUOTE(JSON_EXTRACT(h.datos_nuevos, '$.fecha_limite')), 'null') AS fecha_limite_nueva,
      CAST(JSON_UNQUOTE(JSON_EXTRACT(h.datos_nuevos, '$.monto_descuento')) AS DECIMAL(12,2)) AS monto_nuevo,
      h.motivo,
      DATE_FORMAT(h.creado_en, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM bitacora h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      LEFT JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.tabla_afectada = ? AND h.registro_id = ? AND h.accion = 'UPDATE'
      ORDER BY h.creado_en DESC, h.id_bitacora DESC`;
    const [rows]: any = await connector.query(query, [TABLAS_BITACORA.DESCUENTO_INSCRIPCION, String(idCiclo)]);
    return rows;
  }
}
