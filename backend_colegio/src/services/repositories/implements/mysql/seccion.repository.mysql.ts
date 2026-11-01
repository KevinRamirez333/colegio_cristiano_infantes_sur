import type { PoolConnection } from 'mysql2/promise';
import { SeccionRepository, SeccionSelector } from '../../seccion.repository';
import { Seccion } from '../../domain/seccion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface SeccionParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos de la sección necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerSeccionParaBitacora(conexion: PoolConnection, id: number): Promise<SeccionParaBitacora> {
  const [filas]: any = await conexion.query('select nombre, estado from secciones where id_seccion = ? for update', [
    id,
  ]);
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Sección no encontrada');
  }
  return filas[0] as SeccionParaBitacora;
}

function describirSeccion(nombre: string): string {
  return `Sección ${nombre}`;
}

export class SeccionRepositoryMySQL implements SeccionRepository {
  async crearSeccion(seccion: Seccion, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into secciones (nombre) values (?)', [seccion.nombre]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SECCIONES,
        registro_id: id,
        descripcion_resumen: describirSeccion(seccion.nombre),
        proceso: PROCESOS_BITACORA.SECCIONES,
        accion: 'INSERT',
        datos_nuevos: { nombre: seccion.nombre },
      });
      return id;
    });
  }
  async obtenerSecciones(): Promise<Seccion[]> {
    const query = `SELECT id_seccion, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM secciones`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerSeccionesSelector(): Promise<SeccionSelector[]> {
    const query = `SELECT id_seccion, nombre
      FROM secciones
      WHERE estado = 1
      ORDER BY nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerSeccionPorId(id: number): Promise<Seccion | null> {
    const query = `SELECT id_seccion, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM secciones WHERE id_seccion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Seccion;
  }
  async obtenerSeccionPorNombre(nombre: string): Promise<Seccion | null> {
    const query = `SELECT id_seccion, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM secciones WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Seccion;
  }
  async actualizarSeccion(id: number, seccion: Seccion, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerSeccionParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: seccion.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update secciones set nombre = ? where id_seccion = ?', [seccion.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SECCIONES,
        registro_id: id,
        descripcion_resumen: describirSeccion(actual.nombre),
        proceso: PROCESOS_BITACORA.SECCIONES,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarSeccion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarSeccion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const seccion = await leerSeccionParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(seccion.estado) === activo) {
        return;
      }
      await conexion.query('update secciones set estado = ? where id_seccion = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.SECCIONES,
        registro_id: id,
        descripcion_resumen: describirSeccion(seccion.nombre),
        proceso: PROCESOS_BITACORA.SECCIONES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
