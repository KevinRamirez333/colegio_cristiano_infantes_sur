import type { PoolConnection } from 'mysql2/promise';
import { TipoEmpleadoRepository } from '../../tipoEmpleado.repository';
import { TipoEmpleado } from '../../domain/tipoEmpleado';
import { CargoTipoEmpleado } from '../../domain/cargoTipoEmpleado';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface TipoEmpleadoParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos del tipo de empleado necesarios para armar la bitácora y bloquea su fila hasta
// que termine la transacción.
async function leerTipoEmpleadoParaBitacora(
  conexion: PoolConnection,
  id: number,
): Promise<TipoEmpleadoParaBitacora> {
  const [filas]: any = await conexion.query('select nombre, estado from tipos_empleado where id_tipo = ? for update', [
    id,
  ]);
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
  }
  return filas[0] as TipoEmpleadoParaBitacora;
}

function describirTipoEmpleado(nombre: string): string {
  return `Tipo de empleado ${nombre}`;
}

// Texto para la bitácora de un vínculo: "Docente - Matemática".
async function describirVinculoTipoCargo(
  conexion: PoolConnection,
  idTipo: number,
  idCargo: number,
): Promise<string> {
  const [filas]: any = await conexion.query(
    `select t.nombre as tipo, c.nombre as cargo
     from tipos_empleado t, cargos c
     where t.id_tipo = ? and c.id_cargo = ?`,
    [idTipo, idCargo],
  );
  return `${filas[0].tipo} - ${filas[0].cargo}`;
}

export class TipoEmpleadoRepositoryMySQL implements TipoEmpleadoRepository {
  async crearTipoEmpleado(tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into tipos_empleado (nombre) values (?)', [tipo.nombre]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPOS_EMPLEADO,
        registro_id: id,
        descripcion_resumen: describirTipoEmpleado(tipo.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_EMPLEADO,
        accion: 'INSERT',
        datos_nuevos: { nombre: tipo.nombre },
      });
      return id;
    });
  }
  async obtenerTiposEmpleado(): Promise<TipoEmpleado[]> {
    const query = `SELECT id_tipo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_empleado`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null> {
    const query = `SELECT id_tipo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_empleado WHERE id_tipo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEmpleado;
  }
  async actualizarTipoEmpleado(id: number, tipo: TipoEmpleado, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerTipoEmpleadoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: tipo.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update tipos_empleado set nombre = ? where id_tipo = ?', [tipo.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPOS_EMPLEADO,
        registro_id: id,
        descripcion_resumen: describirTipoEmpleado(actual.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_EMPLEADO,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarTipoEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const tipo = await leerTipoEmpleadoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(tipo.estado) === activo) {
        return;
      }
      await conexion.query('update tipos_empleado set estado = ? where id_tipo = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPOS_EMPLEADO,
        registro_id: id,
        descripcion_resumen: describirTipoEmpleado(tipo.nombre),
        proceso: PROCESOS_BITACORA.TIPOS_EMPLEADO,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]> {
    const query = `SELECT c.id_cargo, c.nombre,
      CASE WHEN tec.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_empleado_cargo tec
      INNER JOIN cargos c ON tec.id_cargo = c.id_cargo
      WHERE tec.id_tipo = ?`;
    const [rows]: any = await connector.query(query, [idTipo]);
    return rows;
  }
  // Asignar un cargo a un tipo es un INSERT la primera vez y un UPDATE (inactivo -> activo) si
  // el vínculo ya existía desactivado. Si ya estaba activo no cambia nada y no se registra.
  async asignarCargoATipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from tipo_empleado_cargo where id_tipo = ? and id_cargo = ? for update',
        [idTipo, idCargo],
      );
      const vinculoExistente = vinculos.length > 0;
      if (vinculoExistente && vinculos[0].estado) {
        return;
      }

      await conexion.query(
        `insert into tipo_empleado_cargo (id_tipo, id_cargo) values (?, ?)
         on duplicate key update estado = 1`,
        [idTipo, idCargo],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPO_EMPLEADO_CARGO,
        registro_id: `${idTipo}-${idCargo}`,
        descripcion_resumen: await describirVinculoTipoCargo(conexion, idTipo, idCargo),
        proceso: PROCESOS_BITACORA.TIPOS_EMPLEADO,
        accion: vinculoExistente ? 'UPDATE' : 'INSERT',
        datos_anteriores: vinculoExistente ? { estado: 'inactivo' } : null,
        datos_nuevos: { estado: 'activo' },
      });
    });
  }
  async desactivarCargoDeTipo(idTipo: number, idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from tipo_empleado_cargo where id_tipo = ? and id_cargo = ? for update',
        [idTipo, idCargo],
      );
      if (vinculos.length === 0 || !vinculos[0].estado) {
        return;
      }

      await conexion.query('update tipo_empleado_cargo set estado = 0 where id_tipo = ? and id_cargo = ?', [
        idTipo,
        idCargo,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.TIPO_EMPLEADO_CARGO,
        registro_id: `${idTipo}-${idCargo}`,
        descripcion_resumen: await describirVinculoTipoCargo(conexion, idTipo, idCargo),
        proceso: PROCESOS_BITACORA.TIPOS_EMPLEADO,
        accion: 'UPDATE',
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
    });
  }
  async obtenerVinculoActivoDeCargo(
    idCargo: number,
  ): Promise<{ id_tipo: number; nombreTipo: string } | null> {
    const query = `SELECT tec.id_tipo, t.nombre AS nombreTipo
      FROM tipo_empleado_cargo tec
      INNER JOIN tipos_empleado t ON tec.id_tipo = t.id_tipo
      WHERE tec.id_cargo = ? AND tec.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idCargo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }
}
