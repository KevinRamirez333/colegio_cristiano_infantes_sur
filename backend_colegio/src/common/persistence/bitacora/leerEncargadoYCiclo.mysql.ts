import type { PoolConnection } from 'mysql2/promise';

export interface EncargadoYCiclo {
  encargado: string;
  anio: number;
}

// Nombre del encargado y año del ciclo de un pago, para armar la descripción de la bitácora.
// Se lee con la misma conexión de la transacción del pago.
export async function leerEncargadoYCiclo(
  conexion: PoolConnection,
  idEncargado: number,
  idCiclo: number,
): Promise<EncargadoYCiclo> {
  const [filas]: any = await conexion.query(
    `select concat(e.nombre, ' ', e.apellido) as encargado, c.anio
     from encargados e, ciclo_escolar c
     where e.id_encargado = ? and c.id_ciclo = ?`,
    [idEncargado, idCiclo],
  );
  if (filas.length === 0) {
    throw new Error('No se pudo leer el encargado o el ciclo del pago');
  }
  return filas[0] as EncargadoYCiclo;
}
