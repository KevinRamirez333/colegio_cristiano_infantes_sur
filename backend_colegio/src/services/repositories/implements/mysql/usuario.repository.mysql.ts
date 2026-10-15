import { UsuarioRepository } from '../../usuario.repository';
import { Usuario } from '../../domain/usuario';
import { PermisoUsuario } from '../../domain/permisoUsuario';
import connector from '../../../../common/persistence/persistence.mysql';

export class UsuarioRepositoryMySQL implements UsuarioRepository {
  async crear(usuario: Usuario): Promise<number> {
    const query =
      'Insert into usuarios (id_empleado, nombre_usuario, password_hash,email) VALUES (?, ?, ?, ?)';
    const values = [
      usuario.id_empleado,
      usuario.nombre_usuario,
      usuario.password_hash,
      usuario.email,
    ];

    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async desactivarUsuario(id: number): Promise<void> {
    const query = 'update usuarios set estado = 0 where id_usuario =?';

    await connector.query(query, [id]);
  }
  async activarUsuario(id: number): Promise<void> {
    const query = 'update usuarios set estado = 1 where id_usuario = ?';
    await connector.query(query, [id]);
  }
  async obtenerUsuarios(): Promise<Usuario[]> {
    const query = `SELECT
    u.id_usuario,
    u.nombre_usuario,
    u.email,
    e.nombre,
    e.apellido,
    r.nombre AS rol,
    r.id_rol,
    CASE WHEN u.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
    FROM usuarios u
    INNER JOIN empleados e ON u.id_empleado = e.id_empleado
    LEFT JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
    LEFT JOIN roles r ON ur.id_rol = r.id_rol`;

    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerUsuarioPorId(id: number): Promise<Usuario | null> {
    const query = `SELECT
      u.id_usuario, u.id_empleado, u.nombre_usuario, u.email,
      r.nombre AS rol, r.id_rol
      FROM usuarios u
      LEFT JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
      LEFT JOIN roles r ON ur.id_rol = r.id_rol
      WHERE u.id_usuario = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Usuario;
  }
  async usuarioEstaActivo(id: number): Promise<boolean> {
    const [rows]: any = await connector.query('SELECT estado FROM usuarios WHERE id_usuario = ?', [id]);
    // Si la cuenta ya no existe, tampoco está activa. mysql2 entrega estado como número (1/0),
    // por eso se compara con 1 en lugar de usarlo directamente como booleano.
    return rows.length > 0 && rows[0].estado === 1;
  }
  async actualizarNombreUsuario(nombre: string, id: number): Promise<void> {
    const query = 'update usuarios set nombre_usuario = ? where id_usuario = ?';
    await connector.query(query, [nombre, id]);
  }
  async obtenerUsuarioPorEmail(email: string): Promise<Usuario | null> {
    const query = `SELECT
      u.id_usuario, u.id_empleado, u.nombre_usuario, u.email,
      r.nombre AS rol, r.id_rol
      FROM usuarios u
      LEFT JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
      LEFT JOIN roles r ON ur.id_rol = r.id_rol
      WHERE u.email = ?`;
    const [rows]: any = await connector.query(query, [email]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Usuario;
  }
  async actualizarEmailUsuario(email: string, id: number): Promise<void> {
    const query = 'update usuarios set email = ? where id_usuario = ?';
    await connector.query(query, [email, id]);
  }
  async obtenerUsuarioPorEmpleado(idEmpleado: number): Promise<Usuario | null> {
    const query = `SELECT
      u.id_usuario, u.id_empleado, u.nombre_usuario, u.email,
      r.nombre AS rol, r.id_rol
      FROM usuarios u
      LEFT JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
      LEFT JOIN roles r ON ur.id_rol = r.id_rol
      WHERE u.id_empleado = ?`;
    const [rows]: any = await connector.query(query, [idEmpleado]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Usuario;
  }
  async asignarRolUsuario(id: number, idRol: number): Promise<void> {
    // El sistema trabaja con un solo rol por usuario: se elimina la asignación
    // previa (si existe) antes de insertar la nueva.
    await connector.query('delete from usuario_rol where id_usuario = ?', [id]);
    await connector.query('insert into usuario_rol (id_usuario, id_rol) values (?, ?)', [
      id,
      idRol,
    ]);
  }
  async obtenerUsuarioPorNombre(nombre_usuario: string): Promise<Usuario | null> {
    const query = `SELECT
      u.id_usuario, u.id_empleado, u.nombre_usuario, u.email, u.password_hash, u.estado,
      r.nombre AS rol, e.nombre AS nombre_empleado, e.apellido AS apellido_empleado
      FROM usuarios u
      LEFT JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
      LEFT JOIN roles r ON ur.id_rol = r.id_rol
      INNER JOIN empleados e ON u.id_empleado = e.id_empleado
      WHERE u.nombre_usuario = ?
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [nombre_usuario]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Usuario;
  }
  async resetPassword(id: number, passwordHash: string): Promise<void> {
    const query = `
      UPDATE usuarios
      SET password_hash = ?
      WHERE id_usuario = ?
      `;

    await connector.query(query, [passwordHash, id]);

  }
  async actualizarPassword(id: number, passwordHash: string): Promise<void> {
    const query = `
UPDATE usuarios
SET password_hash = ?
WHERE id_usuario = ?
`;

    await connector.query(query, [passwordHash, id]);
  }
  async obtenerPasswordHashPorId(id: number): Promise<string | null> {
    const query = 'select password_hash from usuarios where id_usuario = ?';
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0].password_hash;
  }
  async obtenerPermisosEspecialesDeUsuario(id: number): Promise<PermisoUsuario[]> {
    const query = `SELECT p.id_permiso, p.codigo, p.modulo, p.accion, p.nombre, p.descripcion,
      up.permitido,
      CASE WHEN up.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM usuario_permiso up
      INNER JOIN permisos p ON up.id_permiso = p.id_permiso
      WHERE up.id_usuario = ?`;
    const [rows]: any = await connector.query(query, [id]);
    return rows.map((fila: any) => ({ ...fila, permitido: Boolean(fila.permitido) }));
  }
  async asignarPermisoEspecial(id: number, idPermiso: number, permitido: boolean): Promise<void> {
    const query = `insert into usuario_permiso (id_usuario, id_permiso, permitido) values (?,?,?)
      on duplicate key update permitido = ?, estado = 1`;
    await connector.query(query, [id, idPermiso, permitido, permitido]);
  }
  async desactivarPermisoEspecial(id: number, idPermiso: number): Promise<void> {
    const query = 'update usuario_permiso set estado = 0 where id_usuario = ? and id_permiso = ?';
    await connector.query(query, [id, idPermiso]);
  }
}
