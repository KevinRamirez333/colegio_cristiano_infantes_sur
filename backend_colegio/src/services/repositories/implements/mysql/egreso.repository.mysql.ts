import { EgresoRepository } from '../../egreso.repository';
import { Egreso } from '../../domain/egreso';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';

// Una sola definición del texto de la bitácora para que la creación y la anulación del
// mismo egreso se lean igual. La descripción del egreso es opcional: solo se incluye si existe.
function describirEgreso(
  id: number,
  tipoEgreso: string,
  monto: number,
  descripcion: string | null | undefined,
  anio: number,
): string {
  return [`Egreso No. ${id}`, tipoEgreso, `Q${Number(monto).toFixed(2)}`, descripcion, `Ciclo ${anio}`]
    .filter(Boolean)
    .join(' - ');
}

const QUERY_CABECERA = `SELECT e.id_egreso, e.id_tipo_egreso, e.id_ciclo, e.fecha, e.descripcion, e.monto,
  CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  t.nombre AS tipo_egreso,
  c.anio AS ciclo_anio, c.descripcion AS ciclo_descripcion
  FROM egresos e
  INNER JOIN tipos_egreso t ON t.id_tipo_egreso = e.id_tipo_egreso
  INNER JOIN ciclo_escolar c ON c.id_ciclo = e.id_ciclo`;

export class EgresoRepositoryMySQL implements EgresoRepository {
  async crearEgreso(egreso: Egreso, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const query = `insert into egresos (id_tipo_egreso, id_ciclo, fecha, descripcion, monto) values (?, ?, ?, ?, ?)`;
      const [result]: any = await conexion.query(query, [
        egreso.id_tipo_egreso,
        egreso.id_ciclo,
        egreso.fecha,
        egreso.descripcion ?? null,
        egreso.monto,
      ]);
      const id = result.insertId as number;

      const [filas]: any = await conexion.query(
        `select t.nombre as tipo_egreso, c.anio
         from tipos_egreso t, ciclo_escolar c
         where t.id_tipo_egreso = ? and c.id_ciclo = ?`,
        [egreso.id_tipo_egreso, egreso.id_ciclo],
      );
      const { tipo_egreso, anio } = filas[0];

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EGRESOS,
        registro_id: id,
        descripcion_resumen: describirEgreso(id, tipo_egreso, egreso.monto, egreso.descripcion, anio),
        proceso: PROCESOS_BITACORA.EGRESOS,
        accion: 'INSERT',
        datos_nuevos: {
          tipo_egreso,
          fecha: egreso.fecha,
          monto: Number(egreso.monto),
          descripcion: egreso.descripcion ?? null,
        },
      });
      return id;
    });
  }
  async obtenerEgresosPorCiclo(idCiclo: number): Promise<Egreso[]> {
    const query = `${QUERY_CABECERA} WHERE e.id_ciclo = ? ORDER BY e.fecha DESC, e.id_egreso DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerEgresoPorId(id: number): Promise<Egreso | null> {
    const query = `${QUERY_CABECERA} WHERE e.id_egreso = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Egreso;
  }
  async anularEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        `select t.nombre as tipo_egreso, e.monto, e.descripcion, c.anio
         from egresos e
         inner join tipos_egreso t on t.id_tipo_egreso = e.id_tipo_egreso
         inner join ciclo_escolar c on c.id_ciclo = e.id_ciclo
         where e.id_egreso = ? for update`,
        [id],
      );
      const egreso = filas[0];

      await conexion.query('update egresos set estado = false where id_egreso = ?', [id]);

      // El servicio ya validó que el egreso estaba activo, por eso el estado anterior es 'activo'.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EGRESOS,
        registro_id: id,
        descripcion_resumen: describirEgreso(id, egreso.tipo_egreso, egreso.monto, egreso.descripcion, egreso.anio),
        proceso: PROCESOS_BITACORA.EGRESOS,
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
  async obtenerHistorialAnulacion(idEgreso: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.EGRESOS, idEgreso);
  }
  async obtenerEgresosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<Egreso[]> {
    const query = `${QUERY_CABECERA}
      WHERE e.estado = 1 AND e.id_ciclo = ? AND e.fecha BETWEEN ? AND ?
      ORDER BY e.fecha ASC, e.id_egreso ASC`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
