import type { PoolConnection } from 'mysql2/promise';
import { CargoRepository } from '../../cargo.repository';
import { Cargo } from '../../domain/cargo';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface CargoParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos del cargo necesarios para armar la bitácora y bloquea su fila hasta que termine
// la transacción.
async function leerCargoParaBitacora(conexion: PoolConnection, id: number): Promise<CargoParaBitacora> {
  const [filas]: any = await conexion.query('select nombre, estado from cargos where id_cargo = ? for update', [id]);
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Cargo no encontrado');
  }
  return filas[0] as CargoParaBitacora;
}

function describirCargo(nombre: string): string {
  return `Cargo ${nombre}`;
}

export class CargoRepositoryMySQL implements CargoRepository {
  async crearCargo(cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into cargos (nombre) values (?)', [cargo.nombre]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CARGOS,
        registro_id: id,
        descripcion_resumen: describirCargo(cargo.nombre),
        proceso: PROCESOS_BITACORA.CARGOS,
        accion: 'INSERT',
        datos_nuevos: { nombre: cargo.nombre },
      });
      return id;
    });
  }
  async obtenerCargos(): Promise<Cargo[]> {
    const query = `SELECT id_cargo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM cargos`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCargoPorId(id: number): Promise<Cargo | null> {
    const query = `SELECT id_cargo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM cargos WHERE id_cargo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Cargo;
  }
  async actualizarCargo(id: number, cargo: Cargo, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerCargoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: cargo.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update cargos set nombre = ? where id_cargo = ?', [cargo.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CARGOS,
        registro_id: id,
        descripcion_resumen: describirCargo(actual.nombre),
        proceso: PROCESOS_BITACORA.CARGOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarCargo(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarCargo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const cargo = await leerCargoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(cargo.estado) === activo) {
        return;
      }
      await conexion.query('update cargos set estado = ? where id_cargo = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CARGOS,
        registro_id: id,
        descripcion_resumen: describirCargo(cargo.nombre),
        proceso: PROCESOS_BITACORA.CARGOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
