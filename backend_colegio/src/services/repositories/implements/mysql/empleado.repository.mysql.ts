import type { PoolConnection } from 'mysql2/promise';
import {
  EmpleadoRepository,
  FiltroEmpleadosReporte,
  FilaEmpleadoParaReporte,
  EmpleadoSelector,
} from '../../empleado.repository';
import { Empleado } from '../../domain/empleado';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import {
  desmarcarCatedraticoEnTransaccion,
  marcarCatedraticoEnTransaccion,
} from '../../../../common/persistence/catedratico/cambiarCatedraticoEnTransaccion.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

function describirEmpleado(nombre: string, apellido: string): string {
  return `Empleado ${nombre} ${apellido}`;
}

// Nombres del tipo y del cargo para que la bitácora muestre texto y no ids.
async function leerNombreTipoYCargo(
  conexion: PoolConnection,
  idTipo: number,
  idCargo: number,
): Promise<{ tipo: string; cargo: string }> {
  const [tipos]: any = await conexion.query('select nombre from tipos_empleado where id_tipo = ?', [idTipo]);
  const [cargos]: any = await conexion.query('select nombre from cargos where id_cargo = ?', [idCargo]);
  return { tipo: tipos[0]?.nombre ?? null, cargo: cargos[0]?.nombre ?? null };
}

// Si el cargo cuenta como catedrático (tabla cargo_catedratico), decide sin depender del nombre.
async function esCargoCatedratico(conexion: PoolConnection, idCargo: number): Promise<boolean> {
  const [filas]: any = await conexion.query(
    'select 1 from cargo_catedratico where id_cargo = ? and estado = 1',
    [idCargo],
  );
  return filas.length > 0;
}

// Lee el empleado tal como está hoy y bloquea su fila hasta que termine la transacción.
// La fecha se formatea en la consulta para no generar cambios falsos al comparar.
async function leerEmpleadoParaBitacora(conexion: PoolConnection, id: number): Promise<Record<string, any>> {
  const [filas]: any = await conexion.query(
    `select id_tipo, id_cargo, nombre, apellido, dpi, nit, direccion, telefono,
       DATE_FORMAT(fecha_ingreso, '%Y-%m-%d') as fecha_ingreso, salario_base, estado
     from empleados where id_empleado = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Empleado no encontrado');
  }
  return filas[0];
}

export class EmpleadoRepositoryMySQL implements EmpleadoRepository {
  async crearEmpleado(empleado: Empleado, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const query = `insert into empleados
        (id_tipo, id_cargo, nombre, apellido, dpi, nit, direccion, telefono, fecha_ingreso, salario_base)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      const values = [
        empleado.id_tipo,
        empleado.id_cargo,
        empleado.nombre,
        empleado.apellido,
        empleado.dpi ?? null,
        empleado.nit ?? null,
        empleado.direccion,
        empleado.telefono,
        empleado.fecha_ingreso ?? null,
        empleado.salario_base,
      ];
      const [result]: any = await conexion.query(query, values);
      const id = result.insertId as number;

      const nombres = await leerNombreTipoYCargo(conexion, empleado.id_tipo, empleado.id_cargo);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EMPLEADOS,
        registro_id: id,
        descripcion_resumen: describirEmpleado(empleado.nombre, empleado.apellido),
        proceso: PROCESOS_BITACORA.EMPLEADOS,
        accion: 'INSERT',
        datos_nuevos: {
          tipo: nombres.tipo,
          cargo: nombres.cargo,
          nombre: empleado.nombre,
          apellido: empleado.apellido,
          dpi: empleado.dpi ?? null,
          nit: empleado.nit ?? null,
          direccion: empleado.direccion,
          telefono: empleado.telefono,
          fecha_ingreso: empleado.fecha_ingreso ?? null,
          salario_base: Number(empleado.salario_base),
        },
      });

      // Es un empleado nuevo: no hay cargo anterior, así que solo corresponde marcarlo si el cargo
      // elegido ya es de catedrático (nunca desmarcar).
      if (await esCargoCatedratico(conexion, empleado.id_cargo)) {
        await marcarCatedraticoEnTransaccion(conexion, id, infoAutor, 'marcado automáticamente al crear el empleado');
      }
      return id;
    });
  }
  async obtenerEmpleados(): Promise<Empleado[]> {
    const query = `SELECT
      e.id_empleado, e.id_tipo, e.id_cargo, e.nombre, e.apellido, e.dpi, e.nit,
      e.direccion, e.telefono,
      e.fecha_ingreso, e.salario_base,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      t.nombre AS tipo, c.nombre AS cargo
      FROM empleados e
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEmpleadosSelector(): Promise<EmpleadoSelector[]> {
    const query = `SELECT id_empleado, nombre, apellido
      FROM empleados
      WHERE estado = 1
      ORDER BY nombre, apellido`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEmpleadoPorId(id: number): Promise<Empleado | null> {
    const query = `SELECT
      e.id_empleado, e.id_tipo, e.id_cargo, e.nombre, e.apellido, e.dpi, e.nit,
      e.direccion, e.telefono,
      e.fecha_ingreso, e.salario_base,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      t.nombre AS tipo, c.nombre AS cargo
      FROM empleados e
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo
      WHERE e.id_empleado = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Empleado;
  }
  async desactivarEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  async activarEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const empleado = await leerEmpleadoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(empleado.estado) === activo) {
        return;
      }
      await conexion.query('update empleados set estado = ? where id_empleado = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EMPLEADOS,
        registro_id: id,
        descripcion_resumen: describirEmpleado(empleado.nombre, empleado.apellido),
        proceso: PROCESOS_BITACORA.EMPLEADOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
      // Cascada: si era catedrático, se desmarca junto con el empleado (no hace nada si nunca lo fue).
      // Reactivar al empleado no lo vuelve a marcar: eso se hace a mano desde Catedráticos.
      if (!activo) {
        await desmarcarCatedraticoEnTransaccion(
          conexion,
          id,
          infoAutor,
          motivo,
          'desmarcado automáticamente al desactivar al empleado',
        );
      }
    });
  }
  // `motivoCambio` es obligatorio solo si cambia el salario base: afecta las planillas futuras.
  async actualizarEmpleado(
    id: number,
    empleado: Empleado,
    infoAutor: InfoAutorBitacora,
    motivoCambio: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerEmpleadoParaBitacora(conexion, id);
      const nombresAnteriores = await leerNombreTipoYCargo(conexion, actual.id_tipo, actual.id_cargo);
      const nombresNuevos = await leerNombreTipoYCargo(conexion, empleado.id_tipo, empleado.id_cargo);

      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        {
          tipo: nombresAnteriores.tipo,
          cargo: nombresAnteriores.cargo,
          nombre: actual.nombre,
          apellido: actual.apellido,
          dpi: actual.dpi,
          nit: actual.nit,
          direccion: actual.direccion,
          telefono: actual.telefono,
          fecha_ingreso: actual.fecha_ingreso,
          salario_base: Number(actual.salario_base),
        },
        {
          tipo: nombresNuevos.tipo,
          cargo: nombresNuevos.cargo,
          nombre: empleado.nombre,
          apellido: empleado.apellido,
          dpi: empleado.dpi ?? null,
          nit: empleado.nit ?? null,
          direccion: empleado.direccion,
          telefono: empleado.telefono,
          fecha_ingreso: empleado.fecha_ingreso ? String(empleado.fecha_ingreso).slice(0, 10) : null,
          salario_base: Number(empleado.salario_base),
        },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      if ('salario_base' in datosNuevos && !motivoCambio) {
        throw new Error('Debes indicar el motivo del cambio de salario');
      }

      const query = `update empleados set
        id_tipo = ?, id_cargo = ?, nombre = ?, apellido = ?, dpi = ?, nit = ?,
        direccion = ?, telefono = ?, fecha_ingreso = ?, salario_base = ?
        where id_empleado = ?`;
      const values = [
        empleado.id_tipo,
        empleado.id_cargo,
        empleado.nombre,
        empleado.apellido,
        empleado.dpi ?? null,
        empleado.nit ?? null,
        empleado.direccion,
        empleado.telefono,
        empleado.fecha_ingreso ?? null,
        empleado.salario_base,
        id,
      ];
      await conexion.query(query, values);

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EMPLEADOS,
        registro_id: id,
        descripcion_resumen: describirEmpleado(actual.nombre, actual.apellido),
        proceso: PROCESOS_BITACORA.EMPLEADOS,
        accion: 'UPDATE',
        motivo: motivoCambio,
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });

      // El cargo elegido decide, sin depender de su nombre (ver cargo_catedratico), si el empleado
      // debe estar en la tabla catedraticos. Solo actúa cuando el cargo cambia de "elegible" a "no
      // elegible" (o al revés): entre dos cargos igual de elegibles no se toca nada, para no pisar
      // una pausa manual hecha desde Gestión de Catedráticos.
      if (actual.id_cargo !== empleado.id_cargo) {
        const eraCatedratico = await esCargoCatedratico(conexion, actual.id_cargo);
        const esCatedratico = await esCargoCatedratico(conexion, empleado.id_cargo);
        if (eraCatedratico !== esCatedratico) {
          if (esCatedratico) {
            await marcarCatedraticoEnTransaccion(
              conexion,
              id,
              infoAutor,
              'marcado automáticamente por cambio de cargo',
            );
          } else {
            await desmarcarCatedraticoEnTransaccion(
              conexion,
              id,
              infoAutor,
              motivoCambio,
              'desmarcado automáticamente por cambio de cargo',
            );
          }
        }
      }
    });
  }
  async obtenerEmpleadosParaReporte(filtro: FiltroEmpleadosReporte): Promise<FilaEmpleadoParaReporte[]> {
    let query = `SELECT e.id_cargo, e.id_tipo, e.nombre, e.apellido, e.telefono, e.fecha_ingreso,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      t.nombre AS tipo, c.nombre AS cargo
      FROM empleados e
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo`;
    const condiciones: string[] = [];
    const params: any[] = [];
    if (filtro.idCargo) {
      condiciones.push('e.id_cargo = ?');
      params.push(filtro.idCargo);
    }
    if (filtro.idTipo) {
      condiciones.push('e.id_tipo = ?');
      params.push(filtro.idTipo);
    }
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    query += ' ORDER BY c.nombre, t.nombre, e.nombre, e.apellido';
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
