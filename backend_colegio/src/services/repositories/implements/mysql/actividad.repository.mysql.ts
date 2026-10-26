import { ActividadRepository, FilaActividadParaReporte } from '../../actividad.repository';
import { Actividad } from '../../domain/actividad';
import { HistorialPrecioActividad } from '../../domain/historialPrecioActividad';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeCampoNumerico } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

export class ActividadRepositoryMySQL implements ActividadRepository {
  async crearActividad(actividad: Actividad, infoAutor: InfoAutorBitacora): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [result]: any = await conexion.query(
        'insert into actividades (nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, id_ciclo) values (?, ?, ?, ?, ?, ?, ?)',
        [
          actividad.nombre,
          actividad.descripcion,
          actividad.tipo,
          actividad.monto,
          actividad.fecha_actividad,
          actividad.hora_inicio,
          actividad.id_ciclo,
        ],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ACTIVIDADES,
        registro_id: result.insertId,
        descripcion_resumen: actividad.nombre,
        proceso: PROCESOS_BITACORA.ACTIVIDADES,
        accion: 'INSERT',
        datos_nuevos: {
          nombre: actividad.nombre,
          descripcion: actividad.descripcion ?? null,
          tipo: actividad.tipo,
          monto: Number(actividad.monto),
          fecha_actividad: actividad.fecha_actividad ?? null,
          hora_inicio: actividad.hora_inicio ?? null,
          id_ciclo: actividad.id_ciclo,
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
  // Sincroniza a 'finalizada' las actividades activas cuya fecha ya pasó,
  // comparando contra CURDATE() del propio servidor de BD (no la fecha del
  // navegador de quien consulta). Se corre antes de cada SELECT en vez de con
  // un cron, igual que suspensiones: así el dato siempre queda correcto sin
  // depender de un proceso programado corriendo en el servicio de backend en
  // la nube. El WHERE usa idx_activ_estado_fecha, así que si no hay nada
  // vencido esto es una búsqueda indexada, no un recorrido de toda la tabla.
  private async sincronizarFinalizadas(): Promise<void> {
    const query = `UPDATE actividades SET estado = 'finalizada' WHERE estado = 'activa' AND fecha_actividad < CURDATE()`;
    await connector.query(query);
  }
  async obtenerActividadesPorCiclo(idCiclo: number): Promise<Actividad[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT id_actividad, id_ciclo, nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, estado
      FROM actividades WHERE id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerActividadPorId(id: number): Promise<Actividad | null> {
    await this.sincronizarFinalizadas();
    const query = `SELECT id_actividad, id_ciclo, nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, estado
      FROM actividades WHERE id_actividad = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Actividad;
  }
  // Audita solo los campos que cambiaron. Si el monto cambia, exige motivo; si solo cambian
  // nombre/descripción/tipo/fecha/hora, se permite sin justificar (mismo criterio que libros).
  async actualizarActividad(
    id: number,
    actividad: Actividad,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      // Fecha y hora se leen ya formateadas para compararlas contra lo que manda el frontend
      // (YYYY-MM-DD y HH:mm) sin generar cambios falsos por objetos Date o segundos.
      const [filas]: any = await conexion.query(
        `select nombre, descripcion, tipo, monto,
          DATE_FORMAT(fecha_actividad, '%Y-%m-%d') as fecha_actividad,
          TIME_FORMAT(hora_inicio, '%H:%i') as hora_inicio
         from actividades where id_actividad = ? for update`,
        [id],
      );
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { ...filas[0], monto: Number(filas[0].monto) },
        {
          nombre: actividad.nombre,
          descripcion: actividad.descripcion,
          tipo: actividad.tipo,
          monto: Number(actividad.monto),
          fecha_actividad: actividad.fecha_actividad?.slice(0, 10),
          hora_inicio: actividad.hora_inicio?.slice(0, 5),
        },
      );

      if ('monto' in datosNuevos && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar el monto de una actividad');
      }

      await conexion.query(
        'update actividades set nombre = ?, descripcion = ?, tipo = ?, monto = ?, fecha_actividad = ?, hora_inicio = ? where id_actividad = ?',
        [
          actividad.nombre,
          actividad.descripcion,
          actividad.tipo,
          actividad.monto,
          actividad.fecha_actividad,
          actividad.hora_inicio,
          id,
        ],
      );

      if (huboCambios) {
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.ACTIVIDADES,
          registro_id: id,
          descripcion_resumen: actividad.nombre,
          proceso: PROCESOS_BITACORA.ACTIVIDADES,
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
  async activarActividad(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoActividad(id, 'activa', infoAutor);
  }
  async anularActividad(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoActividad(id, 'anulada', infoAutor);
  }
  // El cambio automático a 'finalizada' (sincronizarFinalizadas) lo hace el sistema sin
  // usuario, por eso no se audita; aquí solo se registran activar/anular hechos por una persona.
  private async cambiarEstadoActividad(
    id: number,
    estadoNuevo: 'activa' | 'anulada',
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [filas]: any = await conexion.query('select nombre, estado from actividades where id_actividad = ? for update', [
        id,
      ]);
      await conexion.query('update actividades set estado = ? where id_actividad = ?', [estadoNuevo, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ACTIVIDADES,
        registro_id: id,
        descripcion_resumen: filas[0].nombre,
        proceso: PROCESOS_BITACORA.ACTIVIDADES,
        accion: 'UPDATE',
        datos_anteriores: { estado: filas[0].estado },
        datos_nuevos: { estado: estadoNuevo },
      });
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async obtenerActividadesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaActividadParaReporte[]> {
    await this.sincronizarFinalizadas();
    const query = `SELECT nombre, tipo, fecha_actividad, hora_inicio, monto, estado
      FROM actividades
      WHERE id_ciclo = ? AND fecha_actividad BETWEEN ? AND ?
      ORDER BY fecha_actividad, hora_inicio`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
  async obtenerHistorialPrecio(idActividad: number): Promise<HistorialPrecioActividad[]> {
    return await obtenerHistorialDeCampoNumerico(TABLAS_BITACORA.ACTIVIDADES, idActividad, 'monto');
  }
}
