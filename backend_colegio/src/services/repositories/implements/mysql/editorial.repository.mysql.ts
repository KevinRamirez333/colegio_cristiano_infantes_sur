import type { PoolConnection } from 'mysql2/promise';
import { EditorialRepository } from '../../editorial.repository';
import { Editorial } from '../../domain/editorial';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface EditorialParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos de la editorial necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerEditorialParaBitacora(conexion: PoolConnection, id: number): Promise<EditorialParaBitacora> {
  const [filas]: any = await conexion.query(
    'select nombre, estado from editorial_libro where id_editorial = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Editorial no encontrada');
  }
  return filas[0] as EditorialParaBitacora;
}

function describirEditorial(nombre: string): string {
  return `Editorial ${nombre}`;
}

export class EditorialRepositoryMySQL implements EditorialRepository {
  async crearEditorial(editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into editorial_libro (nombre) values (?)', [
        editorial.nombre,
      ]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EDITORIAL_LIBRO,
        registro_id: id,
        descripcion_resumen: describirEditorial(editorial.nombre),
        proceso: PROCESOS_BITACORA.EDITORIALES,
        accion: 'INSERT',
        datos_nuevos: { nombre: editorial.nombre },
      });
      return id;
    });
  }
  async obtenerEditoriales(): Promise<Editorial[]> {
    const query = `SELECT id_editorial, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM editorial_libro`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEditorialPorId(id: number): Promise<Editorial | null> {
    const query = `SELECT id_editorial, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM editorial_libro WHERE id_editorial = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Editorial;
  }
  async obtenerEditorialPorNombre(nombre: string): Promise<Editorial | null> {
    const query = `SELECT id_editorial, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM editorial_libro WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Editorial;
  }
  async actualizarEditorial(id: number, editorial: Editorial, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerEditorialParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: editorial.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update editorial_libro set nombre = ? where id_editorial = ?', [editorial.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EDITORIAL_LIBRO,
        registro_id: id,
        descripcion_resumen: describirEditorial(actual.nombre),
        proceso: PROCESOS_BITACORA.EDITORIALES,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarEditorial(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarEditorial(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const editorial = await leerEditorialParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(editorial.estado) === activo) {
        return;
      }
      await conexion.query('update editorial_libro set estado = ? where id_editorial = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.EDITORIAL_LIBRO,
        registro_id: id,
        descripcion_resumen: describirEditorial(editorial.nombre),
        proceso: PROCESOS_BITACORA.EDITORIALES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
}
