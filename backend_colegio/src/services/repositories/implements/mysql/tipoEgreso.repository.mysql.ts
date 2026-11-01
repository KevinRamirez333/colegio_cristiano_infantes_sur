import type { PoolConnection } from 'mysql2/promise';
import { TipoEgresoRepository } from '../../tipoEgreso.repository';
import { TipoEgreso } from '../../domain/tipoEgreso';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface TipoEgresoParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos del tipo de egreso necesarios para armar la bitácora y bloquea su fila hasta
// que termine la transacción.
async function leerTipoEgresoParaBitacora(conexion: PoolConnection, id: number): Promise<TipoEgresoParaBitacora> {
  const [filas]: any = await conexion.query(
    'select nombre, estado from tipos_egreso where id_tipo_egreso = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Tipo de egreso no encontrado');
  }
  return filas[0] as TipoEgresoParaBitacora;
}

function describirTipoEgreso(nombre: string): string {
  return `Tipo de egreso ${nombre}`;
}

export class TipoEgresoRepositoryMySQL implements TipoEgresoRepository {
  async crearTipoEgreso(tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into tipos_egreso (nombre) values (?)', [tipo.nombre]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPOS_EGRESO,
        registro_id: id,
        descripcion_resumen: describirTipoEgreso(tipo.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_EGRESO,
        accion: 'INSERT',
        datos_nuevos: { nombre: tipo.nombre },
      });
      return id;
    });
  }
  async obtenerTiposEgreso(): Promise<TipoEgreso[]> {
    const query = `SELECT id_tipo_egreso, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_egreso`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoEgresoPorId(id: number): Promise<TipoEgreso | null> {
    const query = `SELECT id_tipo_egreso, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_egreso WHERE id_tipo_egreso = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEgreso;
  }
  async obtenerTipoEgresoPorNombre(nombre: string): Promise<TipoEgreso | null> {
    const query = `SELECT id_tipo_egreso, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_egreso WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEgreso;
  }
  async actualizarTipoEgreso(id: number, tipo: TipoEgreso, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerTipoEgresoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: tipo.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update tipos_egreso set nombre = ? where id_tipo_egreso = ?', [tipo.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPOS_EGRESO,
        registro_id: id,
        descripcion_resumen: describirTipoEgreso(actual.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_EGRESO,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarTipoEgreso(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarTipoEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const tipo = await leerTipoEgresoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(tipo.estado) === activo) {
        return;
      }
      await conexion.query('update tipos_egreso set estado = ? where id_tipo_egreso = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPOS_EGRESO,
        registro_id: id,
        descripcion_resumen: describirTipoEgreso(tipo.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_EGRESO,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
