import type { PoolConnection } from 'mysql2/promise';
import { TallaRepository } from '../../talla.repository';
import { Talla } from '../../domain/talla';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface TallaParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos de la talla necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerTallaParaBitacora(conexion: PoolConnection, id: number): Promise<TallaParaBitacora> {
  const [filas]: any = await conexion.query('select nombre, estado from tallas where id_talla = ? for update', [id]);
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Talla no encontrada');
  }
  return filas[0] as TallaParaBitacora;
}

function describirTalla(nombre: string): string {
  return `Talla ${nombre}`;
}

export class TallaRepositoryMySQL implements TallaRepository {
  async crearTalla(talla: Talla, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into tallas (nombre) values (?)', [talla.nombre]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TALLAS,
        registro_id: id,
        descripcion_resumen: describirTalla(talla.nombre),
        proceso: PROCESOS_BITACORA.TALLAS,
        accion: 'INSERT',
        datos_nuevos: { nombre: talla.nombre },
      });
      return id;
    });
  }
  async obtenerTallas(): Promise<Talla[]> {
    const query = `SELECT id_talla, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tallas`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTallaPorId(id: number): Promise<Talla | null> {
    const query = `SELECT id_talla, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tallas WHERE id_talla = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Talla;
  }
  async obtenerTallaPorNombre(nombre: string): Promise<Talla | null> {
    const query = `SELECT id_talla, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tallas WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Talla;
  }
  async actualizarTalla(id: number, talla: Talla, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerTallaParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: talla.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update tallas set nombre = ? where id_talla = ?', [talla.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TALLAS,
        registro_id: id,
        descripcion_resumen: describirTalla(actual.nombre),
        proceso: PROCESOS_BITACORA.TALLAS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarTalla(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarTalla(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const talla = await leerTallaParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(talla.estado) === activo) {
        return;
      }
      await conexion.query('update tallas set estado = ? where id_talla = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TALLAS,
        registro_id: id,
        descripcion_resumen: describirTalla(talla.nombre),
        proceso: PROCESOS_BITACORA.TALLAS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async tallaTuvoVentas(id: number): Promise<boolean> {
    const query = `SELECT 1 FROM detalle_pago_uniforme d
      INNER JOIN uniforme_talla ut ON ut.id_uniforme_talla = d.id_uniforme_talla
      WHERE ut.id_talla = ? LIMIT 1`;
    const [rows]: any = await connector.query(query, [id]);
    return rows.length > 0;
  }
}
