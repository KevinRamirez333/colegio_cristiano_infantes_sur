import type { PoolConnection } from 'mysql2/promise';
import { Permiso } from '../../domain/permiso';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { DatosEditablesPermiso, PermisoRepository, PermisoSelector } from '../../permiso.repository';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface PermisoParaBitacora {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  estado: number;
}

// Lee los datos del permiso necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerPermisoParaBitacora(conexion: PoolConnection, id: number): Promise<PermisoParaBitacora> {
  const [filas]: any = await conexion.query(
    'select codigo, nombre, descripcion, estado from permisos where id_permiso = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Permiso no encontrado');
  }
  return filas[0] as PermisoParaBitacora;
}

function describirPermiso(permiso: PermisoParaBitacora): string {
  return `Permiso ${permiso.codigo}`;
}

export class PermisoRepositoryMySQL implements PermisoRepository {
  async obtenerTodosPermisos(): Promise<Permiso[]> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM permisos`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerPermisosSelector(): Promise<PermisoSelector[]> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion
      FROM permisos
      WHERE estado = 1
      ORDER BY modulo, accion`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerPermisoPorId(id: number): Promise<Permiso | null> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM permisos WHERE id_permiso = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Permiso;
  }
  async actualizarPermiso(id: number, datos: DatosEditablesPermiso, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerPermisoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre, descripcion: actual.descripcion },
        { nombre: datos.nombre, descripcion: datos.descripcion },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update permisos set nombre = ?, descripcion = ? where id_permiso = ?', [
        datos.nombre,
        datos.descripcion,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PERMISOS,
        registro_id: id,
        descripcion_resumen: describirPermiso(actual),
        proceso: PROCESOS_BITACORA.PERMISOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async desactivarPermiso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  async activarPermiso(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const permiso = await leerPermisoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(permiso.estado) === activo) {
        return;
      }
      await conexion.query('update permisos set estado = ? where id_permiso = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PERMISOS,
        registro_id: id,
        descripcion_resumen: describirPermiso(permiso),
        proceso: PROCESOS_BITACORA.PERMISOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
