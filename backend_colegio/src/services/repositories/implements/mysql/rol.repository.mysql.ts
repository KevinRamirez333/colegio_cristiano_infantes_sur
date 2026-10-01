import { Rol } from '../../domain/rol';
import { Permiso } from '../../domain/permiso';
import { RolRepository, RolSelector } from '../../rol.repository';
import connector from '../../../../common/persistence/persistence.mysql';

export class RolRepositoryMySQL implements RolRepository {
  async obtenerTodosRoles(): Promise<Rol[]> {
    const query = `SELECT id_rol, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM roles`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerRolesSelector(): Promise<RolSelector[]> {
    const query = `SELECT id_rol, nombre
      FROM roles
      WHERE estado = 1
      ORDER BY nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerRolPorId(id: number): Promise<Rol | null> {
    const query = `SELECT id_rol, nombre, descripcion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM roles WHERE id_rol = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Rol;
  }
  async crearRol(rol: Rol): Promise<number> {
    const query = 'insert into roles (nombre, descripcion) values (?,?)';
    const values = [rol.nombre, rol.descripcion];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async actualizarRol(id: number, rol: Rol): Promise<void> {
    const query = 'update roles set nombre = ?, descripcion = ? where id_rol =?';
    const values = [rol.nombre, rol.descripcion, id];
    await connector.query(query, values);
  }
  async desactivarRol(id: number): Promise<void> {
    const query = 'update roles set estado = 0 where id_rol =?';
    await connector.query(query, [id]);
  }
  async activarRol(id: number): Promise<void> {
    const query = 'update roles set estado = 1 where id_rol =?';
    await connector.query(query, [id]);
  }
  async obtenerPermisosDeRol(id: number): Promise<Permiso[]> {
    const query = `SELECT p.id_permiso, p.codigo, p.modulo, p.accion, p.nombre, p.descripcion,
      CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM rol_permiso rp
      INNER JOIN permisos p ON rp.id_permiso = p.id_permiso
      WHERE rp.id_rol = ?`;
    const [rows]: any = await connector.query(query, [id]);
    return rows;
  }
  async asignarPermisos(id: number, idsPermiso: number[]): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      await conexion.query('delete from rol_permiso where id_rol = ?', [id]);
      if (idsPermiso.length > 0) {
        const values = idsPermiso.map((idPermiso) => [id, idPermiso]);
        await conexion.query('insert into rol_permiso (id_rol, id_permiso) values ?', [values]);
      }
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
}
