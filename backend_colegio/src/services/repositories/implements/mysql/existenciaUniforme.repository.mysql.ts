import type { PoolConnection } from 'mysql2/promise';
import { ExistenciaUniformeRepository } from '../../existenciaUniforme.repository';
import { ExistenciaUniforme } from '../../domain/existenciaUniforme';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { capitalizarTexto } from '../../../../common/utils/capitalizarTexto';
import { TipoMovimientoExistencia } from '../../domain/movimientoExistencia';
import { ErrorConflicto } from '../../../../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface ExistenciaParaBitacora {
  id_uniforme: number;
  id_talla: number;
  existencias: number;
  estado: number;
}

// Lee la existencia (uniforme + talla) tal como está hoy y bloquea solo su fila hasta que termine
// la transacción.
async function leerExistenciaParaBitacora(conexion: PoolConnection, id: number): Promise<ExistenciaParaBitacora> {
  const [filas]: any = await conexion.query(
    'select id_uniforme, id_talla, existencias, estado from uniforme_talla where id_uniforme_talla = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Existencia no encontrada');
  }
  return filas[0] as ExistenciaParaBitacora;
}

// Texto de la bitácora: "Camiseta Deportiva - Talla M". El nombre del uniforme se guarda en
// minúsculas en la BD; se capitaliza como en la pantalla de gestión.
async function describirExistencia(conexion: PoolConnection, idUniforme: number, idTalla: number): Promise<string> {
  const [filas]: any = await conexion.query(
    `select u.nombre as uniforme, t.nombre as talla
     from uniformes u, tallas t
     where u.id_uniforme = ? and t.id_talla = ?`,
    [idUniforme, idTalla],
  );
  return `${capitalizarTexto(filas[0].uniforme)} - Talla ${filas[0].talla}`;
}

const QUERY_BASE = `SELECT ut.id_uniforme_talla, ut.id_uniforme, ut.id_talla, ut.existencias,
  CASE WHEN ut.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  u.nombre AS uniforme, u.monto,
  CASE WHEN u.estado = 1 THEN 'activo' ELSE 'inactivo' END AS uniforme_estado,
  t.nombre AS talla,
  CASE WHEN t.estado = 1 THEN 'activo' ELSE 'inactivo' END AS talla_estado
  FROM uniforme_talla ut
  INNER JOIN uniformes u ON u.id_uniforme = ut.id_uniforme
  INNER JOIN tallas t ON t.id_talla = ut.id_talla`;

export class ExistenciaUniformeRepositoryMySQL implements ExistenciaUniformeRepository {
  async crearExistencia(existencia: ExistenciaUniforme, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into uniforme_talla (id_uniforme, id_talla, existencias) values (?, ?, ?)',
        [existencia.id_uniforme, existencia.id_talla, existencia.existencias],
      );
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.UNIFORME_TALLA,
        registro_id: id,
        descripcion_resumen: await describirExistencia(conexion, existencia.id_uniforme, existencia.id_talla),
        proceso: PROCESOS_BITACORA.EXISTENCIAS_UNIFORMES,
        accion: 'INSERT',
        datos_nuevos: { existencias: Number(existencia.existencias) },
      });
      return id;
    });
  }
  async obtenerExistencias(): Promise<ExistenciaUniforme[]> {
    const [rows]: any = await connector.query(QUERY_BASE);
    return rows;
  }
  async obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null> {
    const [rows]: any = await connector.query(`${QUERY_BASE} WHERE ut.id_uniforme_talla = ?`, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as ExistenciaUniforme;
  }
  async obtenerExistenciaPorUniformeYTalla(idUniforme: number, idTalla: number): Promise<ExistenciaUniforme | null> {
    const [rows]: any = await connector.query(`${QUERY_BASE} WHERE ut.id_uniforme = ? AND ut.id_talla = ?`, [
      idUniforme,
      idTalla,
    ]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as ExistenciaUniforme;
  }
  // Un movimiento de inventario suma (entrada) o resta (salida) una cantidad a la existencia, y
  // siempre lleva motivo. La nueva existencia se calcula aquí, dentro de la transacción y con la
  // fila bloqueada, para que dos movimientos simultáneos no se pisen.
  async registrarMovimiento(
    id: number,
    tipo: TipoMovimientoExistencia,
    cantidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerExistenciaParaBitacora(conexion, id);
      const existenciaAnterior = Number(actual.existencias);
      const existenciaNueva = tipo === 'entrada' ? existenciaAnterior + cantidad : existenciaAnterior - cantidad;
      if (existenciaNueva < 0) {
        throw new ErrorConflicto(`No se puede sacar ${cantidad}: solo hay ${existenciaAnterior} en existencia`);
      }
      await conexion.query('update uniforme_talla set existencias = ? where id_uniforme_talla = ?', [
        existenciaNueva,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.UNIFORME_TALLA,
        registro_id: id,
        descripcion_resumen: await describirExistencia(conexion, actual.id_uniforme, actual.id_talla),
        proceso: PROCESOS_BITACORA.EXISTENCIAS_UNIFORMES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { existencias: existenciaAnterior },
        datos_nuevos: {
          existencias: existenciaNueva,
          movimiento: tipo === 'entrada' ? 'Entrada' : 'Salida',
          cantidad,
        },
      });
    });
  }
  async activarExistencia(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarExistencia(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const existencia = await leerExistenciaParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(existencia.estado) === activo) {
        return;
      }
      await conexion.query('update uniforme_talla set estado = ? where id_uniforme_talla = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.UNIFORME_TALLA,
        registro_id: id,
        descripcion_resumen: await describirExistencia(conexion, existencia.id_uniforme, existencia.id_talla),
        proceso: PROCESOS_BITACORA.EXISTENCIAS_UNIFORMES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async existenciaTuvoVentas(id: number): Promise<boolean> {
    const query = 'SELECT 1 FROM detalle_pago_uniforme WHERE id_uniforme_talla = ? LIMIT 1';
    const [rows]: any = await connector.query(query, [id]);
    return rows.length > 0;
  }
}
