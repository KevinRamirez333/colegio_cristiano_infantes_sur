import type { PoolConnection } from 'mysql2/promise';
import { TipoDocumentoRepository } from '../../tipoDocumento.repository';
import { TipoDocumento } from '../../domain/tipoDocumento';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface TipoDocumentoParaBitacora {
  nombre: string;
  descripcion: string | null;
  estado: number;
}

// Lee los datos del tipo de documento necesarios para armar la bitácora y bloquea su fila hasta
// que termine la transacción.
async function leerTipoDocumentoParaBitacora(
  conexion: PoolConnection,
  id: number,
): Promise<TipoDocumentoParaBitacora> {
  const [filas]: any = await conexion.query(
    'select nombre, descripcion, estado from tipo_documento where id_tipo_documento = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Tipo de documento no encontrado');
  }
  return filas[0] as TipoDocumentoParaBitacora;
}

function describirTipoDocumento(nombre: string): string {
  return `Tipo de documento ${nombre}`;
}

export class TipoDocumentoRepositoryMySQL implements TipoDocumentoRepository {
  async crearTipoDocumento(tipoDocumento: TipoDocumento, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into tipo_documento (nombre, descripcion) values (?, ?)', [
        tipoDocumento.nombre,
        tipoDocumento.descripcion,
      ]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPO_DOCUMENTO,
        registro_id: id,
        descripcion_resumen: describirTipoDocumento(tipoDocumento.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_DOCUMENTO,
        accion: 'INSERT',
        datos_nuevos: { nombre: tipoDocumento.nombre, descripcion: tipoDocumento.descripcion ?? null },
      });
      return id;
    });
  }
  async obtenerTiposDocumento(): Promise<TipoDocumento[]> {
    const query = `SELECT id_tipo_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_documento`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoDocumentoPorId(id: number): Promise<TipoDocumento | null> {
    const query = `SELECT id_tipo_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_documento WHERE id_tipo_documento = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoDocumento;
  }
  async obtenerTipoDocumentoPorNombre(nombre: string): Promise<TipoDocumento | null> {
    const query = `SELECT id_tipo_documento, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_documento WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoDocumento;
  }
  async actualizarTipoDocumento(
    id: number,
    tipoDocumento: TipoDocumento,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerTipoDocumentoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre, descripcion: actual.descripcion },
        { nombre: tipoDocumento.nombre, descripcion: tipoDocumento.descripcion ?? null },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update tipo_documento set nombre = ?, descripcion = ? where id_tipo_documento = ?', [
        tipoDocumento.nombre,
        tipoDocumento.descripcion,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPO_DOCUMENTO,
        registro_id: id,
        descripcion_resumen: describirTipoDocumento(actual.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_DOCUMENTO,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarTipoDocumento(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarTipoDocumento(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const tipoDocumento = await leerTipoDocumentoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(tipoDocumento.estado) === activo) {
        return;
      }
      await conexion.query('update tipo_documento set estado = ? where id_tipo_documento = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPO_DOCUMENTO,
        registro_id: id,
        descripcion_resumen: describirTipoDocumento(tipoDocumento.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_DOCUMENTO,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
