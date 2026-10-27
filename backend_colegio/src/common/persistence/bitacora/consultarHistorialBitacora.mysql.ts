import connector from '../persistence.mysql';
import type { TablaBitacora } from '../../../services/repositories/domain/bitacora';
import type { HistorialAnulacion } from '../../../services/repositories/domain/historialAnulacion';

// Historial de cambios de un campo numérico (ej. 'monto') de UN registro, leído de la
// bitácora. Devuelve la misma forma que las tablas historial_precio_* para que los modales
// del frontend no cambien. Solo cuenta los UPDATE que tocaron ese campo: un cambio de nombre
// o la creación del registro no aparecen aquí (sí en la bitácora general).
export async function obtenerHistorialDeCampoNumerico(tabla: TablaBitacora, registroId: number, campo: string) {
  const rutaCampo = `$.${campo}`;
  const query = `SELECT h.id_bitacora AS id_historial, h.id_usuario,
    COALESCE(CONCAT(emp.nombre, ' ', emp.apellido), u.nombre_usuario) AS usuario,
    CAST(JSON_UNQUOTE(JSON_EXTRACT(h.datos_anteriores, ?)) AS DECIMAL(12,2)) AS monto_anterior,
    CAST(JSON_UNQUOTE(JSON_EXTRACT(h.datos_nuevos, ?)) AS DECIMAL(12,2)) AS monto_nuevo,
    h.motivo, DATE_FORMAT(h.creado_en, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
    FROM bitacora h
    INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
    LEFT JOIN empleados emp ON emp.id_empleado = u.id_empleado
    WHERE h.tabla_afectada = ? AND h.registro_id = ? AND h.accion = 'UPDATE'
      AND JSON_CONTAINS_PATH(h.datos_nuevos, 'one', ?)
    ORDER BY h.creado_en DESC, h.id_bitacora DESC`;
  const [rows]: any = await connector.query(query, [rutaCampo, rutaCampo, tabla, String(registroId), rutaCampo]);
  return rows;
}

// Quién anuló un registro, cuándo y por qué, leído de la bitácora (acción ANULACION).
// Devuelve la forma que usa ModalMotivoAnulacion: un registro anulado no se reactiva, así
// que normalmente hay una sola fila. La fecha es la que selló la BD al anular.
export async function obtenerHistorialDeAnulacion(
  tabla: TablaBitacora,
  registroId: number,
): Promise<HistorialAnulacion[]> {
  const query = `SELECT h.id_bitacora AS id_historial, h.id_usuario,
    COALESCE(CONCAT(emp.nombre, ' ', emp.apellido), u.nombre_usuario) AS usuario,
    h.motivo, DATE_FORMAT(h.creado_en, '%Y-%m-%d %H:%i:%s') AS fecha_anulacion
    FROM bitacora h
    INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
    LEFT JOIN empleados emp ON emp.id_empleado = u.id_empleado
    WHERE h.tabla_afectada = ? AND h.registro_id = ? AND h.accion = 'ANULACION'
    ORDER BY h.creado_en DESC, h.id_bitacora DESC`;
  const [rows]: any = await connector.query(query, [tabla, String(registroId)]);
  return rows;
}
