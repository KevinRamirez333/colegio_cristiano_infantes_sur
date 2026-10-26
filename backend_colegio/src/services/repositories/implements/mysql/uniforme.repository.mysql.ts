import { UniformeRepository } from '../../uniforme.repository';
import { Uniforme } from '../../domain/uniforme';
import { HistorialPrecioUniforme } from '../../domain/historialPrecioUniforme';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeCampoNumerico } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

export class UniformeRepositoryMySQL implements UniformeRepository {
  async crearUniforme(uniforme: Uniforme, infoAutor: InfoAutorBitacora): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [result]: any = await conexion.query(
        'insert into uniformes (nombre, descripcion, monto) values (?, ?, ?)',
        [uniforme.nombre, uniforme.descripcion, uniforme.monto],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.UNIFORMES,
        registro_id: result.insertId,
        descripcion_resumen: uniforme.nombre,
        proceso: PROCESOS_BITACORA.UNIFORMES,
        accion: 'INSERT',
        datos_nuevos: {
          nombre: uniforme.nombre,
          descripcion: uniforme.descripcion ?? null,
          monto: Number(uniforme.monto),
        },
      });
      await conexion.commit();
      return result.insertId;
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async obtenerUniformes(): Promise<Uniforme[]> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerUniformePorId(id: number): Promise<Uniforme | null> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes WHERE id_uniforme = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Uniforme;
  }
  async obtenerUniformePorNombre(nombre: string): Promise<Uniforme | null> {
    const query = `SELECT id_uniforme, nombre, descripcion, monto,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM uniformes WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Uniforme;
  }
  // Audita solo los campos que cambiaron. Si el monto cambia, exige motivo; si solo cambian
  // nombre/descripción, se permite sin justificar (mismo criterio que libros). Las existencias
  // ya no viven aquí: se manejan por talla en uniforme_talla (existenciaUniforme.repository).
  async actualizarUniforme(
    id: number,
    uniforme: Uniforme,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        'select nombre, descripcion, monto from uniformes where id_uniforme = ? for update',
        [id],
      );
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { ...filas[0], monto: Number(filas[0].monto) },
        {
          nombre: uniforme.nombre,
          descripcion: uniforme.descripcion,
          monto: Number(uniforme.monto),
        },
      );

      if ('monto' in datosNuevos && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar el monto de un uniforme');
      }

      await conexion.query(
        'update uniformes set nombre = ?, descripcion = ?, monto = ? where id_uniforme = ?',
        [uniforme.nombre, uniforme.descripcion, uniforme.monto, id],
      );

      if (huboCambios) {
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.UNIFORMES,
          registro_id: id,
          descripcion_resumen: uniforme.nombre,
          proceso: PROCESOS_BITACORA.UNIFORMES,
          accion: 'UPDATE',
          motivo,
          datos_anteriores: datosAnteriores,
          datos_nuevos: datosNuevos,
        });
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async activarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoUniforme(id, true, infoAutor);
  }
  async desactivarUniforme(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoUniforme(id, false, infoAutor);
  }
  private async cambiarEstadoUniforme(id: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [filas]: any = await conexion.query('select nombre from uniformes where id_uniforme = ? for update', [id]);
      await conexion.query('update uniformes set estado = ? where id_uniforme = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.UNIFORMES,
        registro_id: id,
        descripcion_resumen: filas[0].nombre,
        proceso: PROCESOS_BITACORA.UNIFORMES,
        accion: 'UPDATE',
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]> {
    return await obtenerHistorialDeCampoNumerico(TABLAS_BITACORA.UNIFORMES, idUniforme, 'monto');
  }
}
