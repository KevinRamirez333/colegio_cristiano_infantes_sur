import { BitacoraRepository } from '../../bitacora.repository';
import { FiltrosBitacora, RegistroBitacora, TotalesPorAccion } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';

const DESDE_BITACORA = `FROM bitacora b
  INNER JOIN usuarios u ON u.id_usuario = b.id_usuario
  LEFT JOIN empleados emp ON emp.id_empleado = u.id_empleado`;

// Solo afecta a la búsqueda por texto (no es protección contra inyección SQL: eso lo hacen
// los parámetros "?"). Hace que un % o _ escrito por el usuario se busque como texto normal
// y no como comodín del LIKE.
function escaparCaracteresLike(texto: string): string {
  return texto.replace(/[\\%_]/g, '\\$&');
}

function armarCondiciones(filtros: FiltrosBitacora, incluirAccion: boolean) {
  const condiciones: string[] = [];
  const parametros: unknown[] = [];

  if (filtros.proceso) {
    condiciones.push('b.proceso = ?');
    parametros.push(filtros.proceso);
  }
  if (incluirAccion && filtros.accion) {
    condiciones.push('b.accion = ?');
    parametros.push(filtros.accion);
  }
  if (filtros.fecha_desde) {
    condiciones.push('b.creado_en >= ?');
    parametros.push(`${filtros.fecha_desde} 00:00:00`);
  }
  if (filtros.fecha_hasta) {
    condiciones.push('b.creado_en < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(filtros.fecha_hasta);
  }
  if (filtros.texto) {
    const patron = `%${escaparCaracteresLike(filtros.texto)}%`;
    condiciones.push(`(b.descripcion_resumen LIKE ? OR b.proceso LIKE ? OR b.motivo LIKE ?
      OR b.tabla_afectada LIKE ? OR b.registro_id LIKE ? OR u.nombre_usuario LIKE ?
      OR CONCAT(emp.nombre, ' ', emp.apellido) LIKE ?)`);
    parametros.push(patron, patron, patron, patron, patron, patron, patron);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  return { where, parametros };
}

export class BitacoraRepositoryMySQL implements BitacoraRepository {
  async obtenerRegistros(filtros: FiltrosBitacora): Promise<RegistroBitacora[]> {
    const { where, parametros } = armarCondiciones(filtros, true);
    // DATE_FORMAT en vez de devolver el DATETIME tal cual: mismo motivo de zona horaria que
    // el resto de repositorios con fechas.
    const query = `SELECT b.id_bitacora, b.id_usuario,
      COALESCE(CONCAT(emp.nombre, ' ', emp.apellido), u.nombre_usuario) AS usuario,
      b.tabla_afectada, b.registro_id, b.descripcion_resumen, b.proceso, b.accion, b.motivo,
      b.datos_anteriores, b.datos_nuevos, b.direccion_ip, b.dispositivo,
      DATE_FORMAT(b.creado_en, '%Y-%m-%d %H:%i:%s') AS creado_en
      ${DESDE_BITACORA} ${where}
      ORDER BY b.creado_en DESC, b.id_bitacora DESC
      LIMIT ? OFFSET ?`;
    const desplazamiento = (filtros.pagina - 1) * filtros.por_pagina;
    const [rows]: any = await connector.query(query, [...parametros, filtros.por_pagina, desplazamiento]);
    return rows;
  }
  async contarRegistros(filtros: FiltrosBitacora): Promise<number> {
    const { where, parametros } = armarCondiciones(filtros, true);
    const [rows]: any = await connector.query(`SELECT COUNT(*) AS total ${DESDE_BITACORA} ${where}`, parametros);
    return Number(rows[0].total);
  }
  async contarPorAccion(filtros: FiltrosBitacora): Promise<TotalesPorAccion> {
    const { where, parametros } = armarCondiciones(filtros, false);
    const [rows]: any = await connector.query(
      `SELECT b.accion, COUNT(*) AS total ${DESDE_BITACORA} ${where} GROUP BY b.accion`,
      parametros,
    );
    const totales: TotalesPorAccion = { INSERT: 0, UPDATE: 0, DELETE: 0, ANULACION: 0 };
    for (const fila of rows) {
      totales[fila.accion as keyof TotalesPorAccion] = Number(fila.total);
    }
    return totales;
  }
  async obtenerProcesos(): Promise<string[]> {
    const [rows]: any = await connector.query('SELECT DISTINCT proceso FROM bitacora ORDER BY proceso');
    return rows.map((fila: { proceso: string }) => fila.proceso);
  }
}
