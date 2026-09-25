import { UniformeRepository } from '../../uniforme.repository';
import { Uniforme } from '../../domain/uniforme';
import { HistorialPrecioUniforme } from '../../domain/historialPrecioUniforme';
import connector from '../../../../common/persistence/persistence.mysql';

export class UniformeRepositoryMySQL implements UniformeRepository {
  async crearUniforme(uniforme: Uniforme): Promise<number> {
    const query = 'insert into uniformes (nombre, descripcion, monto, existencias) values (?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [uniforme.nombre, uniforme.descripcion, uniforme.monto, uniforme.existencias]);
    return result.insertId;
  }
  async obtenerUniformes(): Promise<Uniforme[]> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerUniformePorId(id: number): Promise<Uniforme | null> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes WHERE id_uniforme = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Uniforme;
  }
  async obtenerUniformePorNombre(nombre: string): Promise<Uniforme | null> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Uniforme;
  }
  // Si el monto nuevo es distinto del actual, exige motivo y deja constancia en
  // historial_precio_uniforme con el monto anterior (mismo patrón que
  // libro.repository.mysql.ts -> actualizarLibro). Si el monto no cambió, permite
  // editar nombre/descripción/existencias libremente sin justificar nada.
  async actualizarUniforme(
    id: number,
    uniforme: Uniforme,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query('select monto from uniformes where id_uniforme = ? for update', [id]);
      const montoAnterior = Number(filas[0].monto);
      const montoNuevo = Number(uniforme.monto);
      const cambioMonto = montoAnterior !== montoNuevo;

      if (cambioMonto && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar el monto de un uniforme');
      }

      await conexion.query(
        'update uniformes set nombre = ?, descripcion = ?, monto = ?, existencias = ? where id_uniforme = ?',
        [uniforme.nombre, uniforme.descripcion, uniforme.monto, uniforme.existencias, id],
      );

      if (cambioMonto) {
        await conexion.query(
          `insert into historial_precio_uniforme
            (id_uniforme, id_usuario, monto_anterior, monto_nuevo, motivo, fecha_modificacion)
            values (?, ?, ?, ?, ?, ?)`,
          [id, idUsuario, montoAnterior, montoNuevo, motivo!.trim(), fechaModificacion],
        );
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async activarUniforme(id: number): Promise<void> {
    const query = 'update uniformes set estado = 1 where id_uniforme = ?';
    await connector.query(query, [id]);
  }
  async desactivarUniforme(id: number): Promise<void> {
    const query = 'update uniformes set estado = 0 where id_uniforme = ?';
    await connector.query(query, [id]);
  }
  async obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]> {
    // DATE_FORMAT en vez de devolver la columna DATETIME tal cual: mismo motivo de zona
    // horaria que libro.repository.mysql.ts -> obtenerHistorialPrecio.
    const query = `SELECT h.id_historial, h.id_uniforme, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.monto_anterior, h.monto_nuevo, h.motivo,
      DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_precio_uniforme h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_uniforme = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idUniforme]);
    return rows;
  }
}
