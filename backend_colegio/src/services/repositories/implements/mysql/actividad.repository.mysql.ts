import { ActividadRepository, FilaActividadParaReporte } from '../../actividad.repository';
import { Actividad } from '../../domain/actividad';
import { HistorialPrecioActividad } from '../../domain/historialPrecioActividad';
import connector from '../../../../common/persistence/persistence.mysql';

export class ActividadRepositoryMySQL implements ActividadRepository {
  async crearActividad(actividad: Actividad): Promise<number> {
    const query =
      'insert into actividades (nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, id_ciclo) values (?, ?, ?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      actividad.nombre,
      actividad.descripcion,
      actividad.tipo,
      actividad.monto,
      actividad.fecha_actividad,
      actividad.hora_inicio,
      actividad.id_ciclo,
    ]);
    return result.insertId;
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
  // Si el monto nuevo es distinto del actual, exige motivo y deja constancia en
  // historial_precio_actividad con el monto anterior (mismo patrón que
  // libro.repository.mysql.ts -> actualizarLibro). Si el monto no cambió, permite
  // editar nombre/descripción/tipo/fecha/hora libremente sin justificar nada.
  async actualizarActividad(
    id: number,
    actividad: Actividad,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query('select monto from actividades where id_actividad = ? for update', [id]);
      const montoAnterior = Number(filas[0].monto);
      const montoNuevo = Number(actividad.monto);
      const cambioMonto = montoAnterior !== montoNuevo;

      if (cambioMonto && !motivo?.trim()) {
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

      if (cambioMonto) {
        await conexion.query(
          `insert into historial_precio_actividad
            (id_actividad, id_usuario, monto_anterior, monto_nuevo, motivo, fecha_modificacion)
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
  async activarActividad(id: number): Promise<void> {
    const query = `update actividades set estado = 'activa' where id_actividad = ?`;
    await connector.query(query, [id]);
  }
  async anularActividad(id: number): Promise<void> {
    const query = `update actividades set estado = 'anulada' where id_actividad = ?`;
    await connector.query(query, [id]);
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
    // DATE_FORMAT en vez de devolver la columna DATETIME tal cual: mismo motivo de zona
    // horaria que libro.repository.mysql.ts -> obtenerHistorialPrecio.
    const query = `SELECT h.id_historial, h.id_actividad, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.monto_anterior, h.monto_nuevo, h.motivo,
      DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_precio_actividad h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_actividad = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idActividad]);
    return rows;
  }
}
