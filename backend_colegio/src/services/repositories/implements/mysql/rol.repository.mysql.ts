import type { PoolConnection } from 'mysql2/promise';
import { Rol } from '../../domain/rol';
import { Permiso } from '../../domain/permiso';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { RolRepository, RolSelector } from '../../rol.repository';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface RolParaBitacora {
  nombre: string;
  descripcion: string;
  estado: number;
}

// Lee los datos del rol necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerRolParaBitacora(conexion: PoolConnection, id: number): Promise<RolParaBitacora> {
  const [filas]: any = await conexion.query(
    'select nombre, descripcion, estado from roles where id_rol = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Rol no encontrado');
  }
  return filas[0] as RolParaBitacora;
}

function describirRol(rol: RolParaBitacora): string {
  return `Rol ${rol.nombre}`;
}

interface PermisoConCodigo {
  id_permiso: number;
  codigo: string;
}

function ordenarCodigos(permisos: PermisoConCodigo[]): string[] {
  return permisos.map((permiso) => permiso.codigo).sort();
}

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
  async crearRol(rol: Rol, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [resultado]: any = await conexion.query('insert into roles (nombre, descripcion) values (?,?)', [
        rol.nombre,
        rol.descripcion,
      ]);
      const id = resultado.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ROLES,
        registro_id: id,
        descripcion_resumen: `Rol ${rol.nombre}`,
        proceso: PROCESOS_BITACORA.ROLES,
        accion: 'INSERT',
        datos_nuevos: { nombre: rol.nombre, descripcion: rol.descripcion },
      });
      return id;
    });
  }
  async actualizarRol(id: number, rol: Rol, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerRolParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre, descripcion: actual.descripcion },
        { nombre: rol.nombre, descripcion: rol.descripcion },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update roles set nombre = ?, descripcion = ? where id_rol = ?', [
        rol.nombre,
        rol.descripcion,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ROLES,
        registro_id: id,
        descripcion_resumen: describirRol(actual),
        proceso: PROCESOS_BITACORA.ROLES,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async desactivarRol(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  async activarRol(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const rol = await leerRolParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(rol.estado) === activo) {
        return;
      }
      await conexion.query('update roles set estado = ? where id_rol = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ROLES,
        registro_id: id,
        descripcion_resumen: describirRol(rol),
        proceso: PROCESOS_BITACORA.ROLES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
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
  async asignarPermisos(id: number, idsPermiso: number[], infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const rol = await leerRolParaBitacora(conexion, id);
      const [actuales]: any = await conexion.query(
        `select p.id_permiso, p.codigo
         from rol_permiso rp
         inner join permisos p on p.id_permiso = rp.id_permiso
         where rp.id_rol = ? for update`,
        [id],
      );
      const permisosActuales = actuales as PermisoConCodigo[];
      const idsActuales = new Set(permisosActuales.map((permiso) => permiso.id_permiso));
      const idsNuevos = [...new Set(idsPermiso)];

      const quitados = permisosActuales.filter((permiso) => !idsNuevos.includes(permiso.id_permiso));
      const idsAgregados = idsNuevos.filter((idPermiso) => !idsActuales.has(idPermiso));
      let agregados: PermisoConCodigo[] = [];
      if (idsAgregados.length > 0) {
        const [filas]: any = await conexion.query('select id_permiso, codigo from permisos where id_permiso in (?)', [
          idsAgregados,
        ]);
        if (filas.length !== idsAgregados.length) {
          throw new ErrorNoEncontrado('Permiso no encontrado');
        }
        agregados = filas as PermisoConCodigo[];
      }

      // Si el rol ya tiene exactamente esos permisos no hay nada que cambiar ni que registrar.
      if (quitados.length === 0 && agregados.length === 0) {
        return;
      }

      if (quitados.length > 0) {
        await conexion.query('delete from rol_permiso where id_rol = ? and id_permiso in (?)', [
          id,
          quitados.map((permiso) => permiso.id_permiso),
        ]);
      }
      if (agregados.length > 0) {
        await conexion.query('insert into rol_permiso (id_rol, id_permiso) values ?', [
          agregados.map((permiso) => [id, permiso.id_permiso]),
        ]);
      }

      // Una sola entrada por guardado, con los permisos guardados por código (no por id)
      // para que se lean en la pantalla de Bitácora.
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ROL_PERMISO,
        registro_id: id,
        descripcion_resumen: `${describirRol(rol)} - Permisos`,
        proceso: PROCESOS_BITACORA.ROLES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { permisos_quitados: ordenarCodigos(quitados) },
        datos_nuevos: { permisos_agregados: ordenarCodigos(agregados) },
      });
    });
  }
}
