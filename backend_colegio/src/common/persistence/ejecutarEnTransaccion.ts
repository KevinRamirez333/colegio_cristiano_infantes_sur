import type { PoolConnection } from 'mysql2/promise';
import connector from './persistence.mysql';

// Abre una conexión, ejecuta la operación dentro de una transacción y hace commit al
// terminar; si la operación falla en cualquier punto hace rollback. La conexión siempre se
// libera. Todo lo que deba quedar dentro de la transacción (incluida la bitácora) debe
// ejecutarse con `await` dentro de la operación, usando la conexión que recibe.
export async function ejecutarEnTransaccion<T>(operacion: (conexion: PoolConnection) => Promise<T>): Promise<T> {
  const conexion = await connector.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await operacion(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
