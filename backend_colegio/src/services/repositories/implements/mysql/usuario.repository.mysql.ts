import type { PoolConnection } from 'mysql2/promise';
import { UsuarioRepository } from '../../usuario.repository';
import { Usuario } from '../../domain/usuario';
import { PermisoUsuario } from '../../domain/permisoUsuario';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

const EXCEPCION_SIN_EXCEPCION = 'sin excepción';
const EXCEPCION_OTORGADA = 'otorgado';
const EXCEPCION_REVOCADA = 'revocado';

interface UsuarioParaBitacora {
  nombre_usuario: string;
  email: string;
  estado: number;
  empleado: string;
  id_rol: number | null;
  rol: string | null;
}

// Lee los datos del usuario necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerUsuarioParaBitacora(conexion: PoolConnection, id: number): Promise<UsuarioParaBitacora> {
  const [filas]: any = await conexion.query(
    `select u.nombre_usuario, u.email, u.estado, concat(e.nombre, ' ', e.apellido) as empleado,
       r.id_rol, r.nombre as rol
     from usuarios u
     inner join empleados e on e.id_empleado = u.id_empleado
     left join usuario_rol ur on ur.id_usuario = u.id_usuario
     left join roles r on r.id_rol = ur.id_rol
     where u.id_usuario = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Usuario no encontrado');
  }
  return filas[0] as UsuarioParaBitacora;
}

function describirUsuario(usuario: UsuarioParaBitacora): string {
  return `Usuario ${usuario.nombre_usuario} - ${usuario.empleado}`;
}

async function leerCodigoDePermiso(conexion: PoolConnection, idPermiso: number): Promise<string> {
  const [filas]: any = await conexion.query('select codigo from permisos where id_permiso = ?', [idPermiso]);
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Permiso no encontrado');
  }
  return filas[0].codigo as string;
}

async function leerExcepcionActual(conexion: PoolConnection, id: number, idPermiso: number) {
  const [filas]: any = await conexion.query(
    'select permitido, estado from usuario_permiso where id_usuario = ? and id_permiso = ? for update',
    [id, idPermiso],
  );
  return filas.length > 0 ? (filas[0] as { permitido: number; estado: number }) : null;
}

// Traduce la fila de usuario_permiso al texto que se guarda en la bitácora.
function describirExcepcion(excepcion: { permitido: number; estado: number } | null): string {
  if (!excepcion || !excepcion.estado) {
    return EXCEPCION_SIN_EXCEPCION;
  }
  return excepcion.permitido ? EXCEPCION_OTORGADA : EXCEPCION_REVOCADA;
}

export class UsuarioRepositoryMySQL implements UsuarioRepository {
  async crear(usuario: Usuario, idRol: number, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [resultado]: any = await conexion.query(
        'Insert into usuarios (id_empleado, nombre_usuario, password_hash,email) VALUES (?, ?, ?, ?)',
        [usuario.id_empleado, usuario.nombre_usuario, usuario.password_hash, usuario.email],
      );
      const id = resultado.insertId as number;
      // El sistema trabaja con un solo rol por usuario.
      await conexion.query('insert into usuario_rol (id_usuario, id_rol) values (?, ?)', [id, idRol]);

      const [filas]: any = await conexion.query(
        `select concat(e.nombre, ' ', e.apellido) as empleado, r.nombre as rol
         from empleados e, roles r
         where e.id_empleado = ? and r.id_rol = ?`,
        [usuario.id_empleado, idRol],
      );

      // La contraseña nunca se guarda en la bitácora, ni siquiera cifrada.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: `Usuario ${usuario.nombre_usuario} - ${filas[0].empleado}`,
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'INSERT',
        datos_nuevos: {
          nombre_usuario: usuario.nombre_usuario,
          email: usuario.email,
          empleado: filas[0].empleado,
          rol: filas[0].rol,
        },
      });
      return id;
    });
  }
  async desactivarUsuario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  async activarUsuario(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(usuario.estado) === activo) {
        return;
      }
      await conexion.query('update usuarios set estado = ? where id_usuario = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: describirUsuario(usuario),
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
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
  async actualizarNombreUsuario(nombre: string, id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre_usuario: usuario.nombre_usuario },
        { nombre_usuario: nombre },
      );
      if (!huboCambios) {
        return;
      }
      await conexion.query('update usuarios set nombre_usuario = ? where id_usuario = ?', [nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: describirUsuario(usuario),
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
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
  async actualizarEmailUsuario(email: string, id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { email: usuario.email },
        { email },
      );
      if (!huboCambios) {
        return;
      }
      await conexion.query('update usuarios set email = ? where id_usuario = ?', [email, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: describirUsuario(usuario),
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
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
  async asignarRolUsuario(id: number, idRol: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      // Si ya tiene ese rol no hay nada que cambiar ni que registrar.
      if (usuario.id_rol === idRol) {
        return;
      }
      const [rolNuevo]: any = await conexion.query('select nombre from roles where id_rol = ?', [idRol]);
      if (rolNuevo.length === 0) {
        throw new ErrorNoEncontrado('Rol no encontrado');
      }

      // El sistema trabaja con un solo rol por usuario: se elimina la asignación
      // previa (si existe) antes de insertar la nueva.
      await conexion.query('delete from usuario_rol where id_usuario = ?', [id]);
      await conexion.query('insert into usuario_rol (id_usuario, id_rol) values (?, ?)', [id, idRol]);

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: describirUsuario(usuario),
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { rol: usuario.rol },
        datos_nuevos: { rol: rolNuevo[0].nombre },
      });
    });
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
  // La contraseña nunca se guarda en la bitácora, ni siquiera cifrada: solo queda constancia
  // de que se restableció, quién lo hizo y por qué.
  async resetPassword(id: number, passwordHash: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      await conexion.query('UPDATE usuarios SET password_hash = ? WHERE id_usuario = ?', [passwordHash, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: describirUsuario(usuario),
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        motivo,
        datos_nuevos: { contraseña: 'restablecida por un administrador' },
      });
    });
  }
  async actualizarPassword(id: number, passwordHash: string, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      await conexion.query('UPDATE usuarios SET password_hash = ? WHERE id_usuario = ?', [passwordHash, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIOS,
        registro_id: id,
        descripcion_resumen: describirUsuario(usuario),
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        datos_nuevos: { contraseña: 'cambiada por el propio usuario' },
      });
    });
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
  async asignarPermisoEspecial(
    id: number,
    idPermiso: number,
    permitido: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      const codigoPermiso = await leerCodigoDePermiso(conexion, idPermiso);
      const excepcionActual = await leerExcepcionActual(conexion, id, idPermiso);

      const antes = describirExcepcion(excepcionActual);
      const despues = permitido ? EXCEPCION_OTORGADA : EXCEPCION_REVOCADA;
      // Si la excepción ya estaba así, no hay nada que cambiar ni que registrar.
      if (antes === despues) {
        return;
      }

      await conexion.query(
        `insert into usuario_permiso (id_usuario, id_permiso, permitido) values (?,?,?)
         on duplicate key update permitido = ?, estado = 1`,
        [id, idPermiso, permitido, permitido],
      );

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIO_PERMISO,
        registro_id: `${id}-${idPermiso}`,
        descripcion_resumen: `${describirUsuario(usuario)} - Permiso especial ${codigoPermiso}`,
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: excepcionActual ? 'UPDATE' : 'INSERT',
        motivo,
        datos_anteriores: excepcionActual ? { excepcion: antes } : null,
        datos_nuevos: excepcionActual ? { excepcion: despues } : { permiso: codigoPermiso, excepcion: despues },
      });
    });
  }
  async desactivarPermisoEspecial(
    id: number,
    idPermiso: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const usuario = await leerUsuarioParaBitacora(conexion, id);
      const codigoPermiso = await leerCodigoDePermiso(conexion, idPermiso);
      const excepcionActual = await leerExcepcionActual(conexion, id, idPermiso);

      const antes = describirExcepcion(excepcionActual);
      // Si no había una excepción activa, no hay nada que desactivar ni que registrar.
      if (antes === EXCEPCION_SIN_EXCEPCION) {
        return;
      }

      await conexion.query('update usuario_permiso set estado = 0 where id_usuario = ? and id_permiso = ?', [
        id,
        idPermiso,
      ]);

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.USUARIO_PERMISO,
        registro_id: `${id}-${idPermiso}`,
        descripcion_resumen: `${describirUsuario(usuario)} - Permiso especial ${codigoPermiso}`,
        proceso: PROCESOS_BITACORA.USUARIOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { excepcion: antes },
        datos_nuevos: { excepcion: EXCEPCION_SIN_EXCEPCION },
      });
    });
  }
}
