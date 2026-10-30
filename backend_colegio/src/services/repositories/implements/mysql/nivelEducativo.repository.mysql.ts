import { NivelEducativoRepository } from '../../nivelEducativo.repository';
import { NivelEducativo } from '../../domain/nivelEducativo';
import { HistorialPrecioMensualidad } from '../../domain/historialPrecioMensualidad';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeCampoNumerico } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { capitalizarTexto } from '../../../../common/utils/capitalizarTexto';

export class NivelEducativoRepositoryMySQL implements NivelEducativoRepository {
  async crearNivel(nivel: NivelEducativo, infoAutor: InfoAutorBitacora): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [result]: any = await conexion.query(
        'insert into nivel_educativo (nombre, monto_mensual) values (?, ?)',
        [nivel.nombre, nivel.monto_mensual],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.NIVEL_EDUCATIVO,
        registro_id: result.insertId,
        // El nombre se guarda en minúsculas; en la bitácora se muestra capitalizado como en la gestión.
        descripcion_resumen: capitalizarTexto(nivel.nombre),
        proceso: PROCESOS_BITACORA.NIVELES_EDUCATIVOS,
        accion: 'INSERT',
        datos_nuevos: { nombre: nivel.nombre, monto_mensual: Number(nivel.monto_mensual) },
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
  // Audita solo los campos que cambiaron. Si monto_mensual cambia, exige motivo; si solo
  // cambia el nombre, se permite sin justificar.
  async actualizarNivel(
    id: number,
    nivel: NivelEducativo,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        'select nombre, monto_mensual from nivel_educativo where id_nivel = ? for update',
        [id],
      );
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { ...filas[0], monto_mensual: Number(filas[0].monto_mensual) },
        { nombre: nivel.nombre, monto_mensual: Number(nivel.monto_mensual) },
      );

      if ('monto_mensual' in datosNuevos && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar el monto mensual de un nivel educativo');
      }

      await conexion.query('update nivel_educativo set nombre = ?, monto_mensual = ? where id_nivel = ?', [
        nivel.nombre,
        nivel.monto_mensual,
        id,
      ]);

      if (huboCambios) {
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.NIVEL_EDUCATIVO,
          registro_id: id,
          descripcion_resumen: capitalizarTexto(nivel.nombre),
          proceso: PROCESOS_BITACORA.NIVELES_EDUCATIVOS,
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
  async activarNivel(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoNivel(id, true, infoAutor);
  }
  async desactivarNivel(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoNivel(id, false, infoAutor);
  }
  private async cambiarEstadoNivel(id: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [filas]: any = await conexion.query('select nombre from nivel_educativo where id_nivel = ? for update', [id]);
      await conexion.query('update nivel_educativo set estado = ? where id_nivel = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.NIVEL_EDUCATIVO,
        registro_id: id,
        descripcion_resumen: capitalizarTexto(filas[0].nombre),
        proceso: PROCESOS_BITACORA.NIVELES_EDUCATIVOS,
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
  async obtenerHistorialPrecio(idNivel: number): Promise<HistorialPrecioMensualidad[]> {
    return await obtenerHistorialDeCampoNumerico(TABLAS_BITACORA.NIVEL_EDUCATIVO, idNivel, 'monto_mensual');
  }
}
