import type { PoolConnection } from 'mysql2/promise';
import {
  InfoAutorBitacora,
  PROCESOS_BITACORA,
  TABLAS_BITACORA,
} from '../../../services/repositories/domain/bitacora';
import { registrarBitacoraEnTransaccion } from '../bitacora/registrarBitacora.mysql';

// Texto de la bitácora: "Catedrático Juan Pérez" y, si el cambio fue automático, la causa
// entre paréntesis (ej. "marcado automáticamente por cambio de cargo").
async function describirCatedratico(conexion: PoolConnection, idEmpleado: number, nota?: string): Promise<string> {
  const [filas]: any = await conexion.query('select nombre, apellido from empleados where id_empleado = ?', [
    idEmpleado,
  ]);
  const texto = `Catedrático ${filas[0].nombre} ${filas[0].apellido}`;
  return nota ? `${texto} (${nota})` : texto;
}

// Marca al empleado como catedrático con la conexión de una transacción ya abierta. Es un INSERT
// la primera vez y un UPDATE (inactivo -> activo) si ya existía. Si ya estaba activo no cambia
// nada y no se registra.
export async function marcarCatedraticoEnTransaccion(
  conexion: PoolConnection,
  idEmpleado: number,
  infoAutor: InfoAutorBitacora,
  nota?: string,
): Promise<void> {
  const [filas]: any = await conexion.query('select estado from catedraticos where id_empleado = ? for update', [
    idEmpleado,
  ]);
  const existia = filas.length > 0;
  if (existia && filas[0].estado) {
    return;
  }

  await conexion.query(
    `insert into catedraticos (id_empleado) values (?)
     on duplicate key update estado = 1`,
    [idEmpleado],
  );
  await registrarBitacoraEnTransaccion(conexion, {
    ...infoAutor,
    tabla_afectada: TABLAS_BITACORA.CATEDRATICOS,
    registro_id: idEmpleado,
    descripcion_resumen: await describirCatedratico(conexion, idEmpleado, nota),
    proceso: PROCESOS_BITACORA.CATEDRATICOS,
    accion: existia ? 'UPDATE' : 'INSERT',
    datos_anteriores: existia ? { estado: 'inactivo' } : null,
    datos_nuevos: { estado: 'activo' },
  });
}

// Desmarca al empleado como catedrático (UPDATE activo -> inactivo). Si nunca fue catedrático o
// ya estaba inactivo no cambia nada y no se registra. `motivo` solo se pasa en los cambios
// automáticos que heredan el motivo de la acción que los provocó.
export async function desmarcarCatedraticoEnTransaccion(
  conexion: PoolConnection,
  idEmpleado: number,
  infoAutor: InfoAutorBitacora,
  motivo: string | null,
  nota?: string,
): Promise<void> {
  const [filas]: any = await conexion.query('select estado from catedraticos where id_empleado = ? for update', [
    idEmpleado,
  ]);
  if (filas.length === 0 || !filas[0].estado) {
    return;
  }

  await conexion.query('update catedraticos set estado = 0 where id_empleado = ?', [idEmpleado]);
  await registrarBitacoraEnTransaccion(conexion, {
    ...infoAutor,
    tabla_afectada: TABLAS_BITACORA.CATEDRATICOS,
    registro_id: idEmpleado,
    descripcion_resumen: await describirCatedratico(conexion, idEmpleado, nota),
    proceso: PROCESOS_BITACORA.CATEDRATICOS,
    accion: 'UPDATE',
    motivo,
    datos_anteriores: { estado: 'activo' },
    datos_nuevos: { estado: 'inactivo' },
  });
}
