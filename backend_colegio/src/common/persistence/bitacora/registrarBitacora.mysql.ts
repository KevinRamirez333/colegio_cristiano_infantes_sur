import type { PoolConnection } from 'mysql2/promise';
import type { EntradaBitacora } from '../../../services/repositories/domain/bitacora';

const LONGITUD_MAXIMA_DESCRIPCION = 255;

// Inserta la fila de auditoría usando la MISMA conexión de la transacción abierta por el
// repositorio. Así, si falla la operación nunca se audita, y si falla la auditoría el
// repositorio hace rollback del cambio. La fecha (creado_en) la pone la BD, nunca el cliente.
export async function registrarBitacoraEnTransaccion(
  conexion: PoolConnection,
  entrada: EntradaBitacora,
): Promise<void> {
  const motivo = entrada.motivo?.trim() || null;
  if (entrada.accion === 'ANULACION' && !motivo) {
    throw new Error('Debes indicar el motivo de la anulación');
  }
  const descripcion = entrada.descripcion_resumen?.slice(0, LONGITUD_MAXIMA_DESCRIPCION) ?? null;

  await conexion.query(
    `insert into bitacora
      (id_usuario, tabla_afectada, registro_id, descripcion_resumen, proceso, accion, motivo,
       datos_anteriores, datos_nuevos, direccion_ip, dispositivo)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entrada.id_usuario,
      entrada.tabla_afectada,
      String(entrada.registro_id),
      descripcion,
      entrada.proceso,
      entrada.accion,
      motivo,
      entrada.datos_anteriores ? JSON.stringify(entrada.datos_anteriores) : null,
      entrada.datos_nuevos ? JSON.stringify(entrada.datos_nuevos) : null,
      entrada.direccion_ip,
      entrada.dispositivo,
    ],
  );
}
