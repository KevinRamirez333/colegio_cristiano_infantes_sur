import { Permiso } from '../../domain/permiso';
import { PermisoRepository, PermisoSelector } from '../../permiso.repository';
import connector from '../../../../common/persistence/persistence.mysql';

export class PermisoRepositoryMySQL implements PermisoRepository {
  async obtenerTodosPermisos(): Promise<Permiso[]> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM permisos`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerPermisosSelector(): Promise<PermisoSelector[]> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion
      FROM permisos
      WHERE estado = 1
      ORDER BY modulo, accion`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerPermisoPorId(id: number): Promise<Permiso | null> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM permisos WHERE id_permiso = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Permiso;
  }
  async obtenerPermisoPorCodigo(codigo: string): Promise<Permiso | null> {
    const query = `SELECT id_permiso, codigo, modulo, accion, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM permisos WHERE codigo = ?`;
    const [rows]: any = await connector.query(query, [codigo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Permiso;
  }
  async crearPermiso(permiso: Permiso): Promise<number> {
    const query =
      'insert into permisos (codigo, modulo, accion, nombre, descripcion) values (?,?,?,?,?)';
    const values = [
      permiso.codigo,
      permiso.modulo,
      permiso.accion,
      permiso.nombre,
      permiso.descripcion,
    ];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async actualizarPermiso(id: number, permiso: Permiso): Promise<void> {
    const query =
      'update permisos set modulo = ?, accion = ?, nombre = ?, descripcion = ? where id_permiso = ?';
    const values = [permiso.modulo, permiso.accion, permiso.nombre, permiso.descripcion, id];
    await connector.query(query, values);
  }
  async desactivarPermiso(id: number): Promise<void> {
    const query = 'update permisos set estado = 0 where id_permiso = ?';
    await connector.query(query, [id]);
  }
  async activarPermiso(id: number): Promise<void> {
    const query = 'update permisos set estado = 1 where id_permiso = ?';
    await connector.query(query, [id]);
  }
}
