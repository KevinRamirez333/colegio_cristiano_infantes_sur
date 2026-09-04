import { NivelEducativoRepository } from '../../nivelEducativo.repository';
import { NivelEducativo } from '../../domain/nivelEducativo';
import { HistorialPrecioMensualidad } from '../../domain/historialPrecioMensualidad';
import connector from '../../../../common/persistence/persistence.mysql';

export class NivelEducativoRepositoryMySQL implements NivelEducativoRepository {
  async crearNivel(nivel: NivelEducativo): Promise<number> {
    const query = 'insert into nivel_educativo (nombre, monto_mensual) values (?, ?)';
    const [result]: any = await connector.query(query, [nivel.nombre, nivel.monto_mensual]);
    return result.insertId;
  }
  async obtenerNiveles(): Promise<NivelEducativo[]> {
    const query = `SELECT id_nivel, nombre, monto_mensual,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM nivel_educativo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerNivelPorId(id: number): Promise<NivelEducativo | null> {
    const query = `SELECT id_nivel, nombre, monto_mensual,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM nivel_educativo WHERE id_nivel = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as NivelEducativo;
  }
  async obtenerNivelPorNombre(nombre: string): Promise<NivelEducativo | null> {
    const query = `SELECT id_nivel, nombre, monto_mensual,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM nivel_educativo WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as NivelEducativo;
  }
  async actualizarNivel(id: number, nivel: NivelEducativo): Promise<void> {
    const query = 'update nivel_educativo set nombre = ?, monto_mensual = ? where id_nivel = ?';
    await connector.query(query, [nivel.nombre, nivel.monto_mensual, id]);
  }
  async actualizarNivelConHistorial(
    id: number,
    nivel: NivelEducativo,
    idUsuario: number,
    montoAnterior: number,
    motivo: string,
    fechaModificacion: string,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      await conexion.query('update nivel_educativo set nombre = ?, monto_mensual = ? where id_nivel = ?', [
        nivel.nombre,
        nivel.monto_mensual,
        id,
      ]);
      await conexion.query(
        `insert into historial_precio_mensualidad
          (id_nivel, id_usuario, monto_anterior, monto_nuevo, motivo, fecha_modificacion)
          values (?, ?, ?, ?, ?, ?)`,
        [id, idUsuario, montoAnterior, nivel.monto_mensual, motivo, fechaModificacion],
      );
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async activarNivel(id: number): Promise<void> {
    const query = 'update nivel_educativo set estado = 1 where id_nivel = ?';
    await connector.query(query, [id]);
  }
  async desactivarNivel(id: number): Promise<void> {
    const query = 'update nivel_educativo set estado = 0 where id_nivel = ?';
    await connector.query(query, [id]);
  }
  async obtenerHistorialPrecio(idNivel: number): Promise<HistorialPrecioMensualidad[]> {
    // DATE_FORMAT en vez de la columna DATETIME cruda: mismo motivo que en el
    // historial de precios de inscripción/libros, evita el corrimiento de zona
    // horaria al serializar un objeto Date de JS.
    const query = `SELECT h.id_historial, h.id_nivel, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.monto_anterior, h.monto_nuevo, h.motivo,
      DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_precio_mensualidad h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_nivel = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idNivel]);
    return rows;
  }
}
