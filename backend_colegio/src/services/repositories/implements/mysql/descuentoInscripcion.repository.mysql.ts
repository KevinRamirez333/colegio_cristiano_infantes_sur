import { DescuentoInscripcionRepository } from '../../descuentoInscripcion.repository';
import { DescuentoInscripcion, HistorialDescuentoInscripcion } from '../../domain/descuentoInscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

export class DescuentoInscripcionRepositoryMySQL implements DescuentoInscripcionRepository {
  async obtenerPorCiclo(idCiclo: number): Promise<DescuentoInscripcion> {
    const query = 'select id_ciclo, fecha_limite, monto_descuento from descuento_inscripcion where id_ciclo = ?';
    const [rows]: any = await connector.query(query, [idCiclo]);
    if (rows.length === 0) {
      return { id_ciclo: idCiclo, fecha_limite: null, monto_descuento: 0, existe: false };
    }
    return { ...(rows[0] as DescuentoInscripcion), existe: true };
  }

  // Si ya existía una fila para ese ciclo, esto es una EDICIÓN: exige motivo y
  // deja constancia en historial_descuento_inscripcion con los valores
  // anteriores. Si es la primera vez que se configura, se inserta sin más.
  // fechaModificacion la manda el frontend (fechaHoraLocalAhora()), no la
  // genera la BD.
  async guardar(
    idCiclo: number,
    fechaLimite: string | null,
    montoDescuento: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        'select fecha_limite, monto_descuento from descuento_inscripcion where id_ciclo = ? for update',
        [idCiclo],
      );

      if (filas.length > 0) {
        if (!motivo?.trim()) {
          throw new Error('Debes indicar el motivo para modificar el descuento por pronto pago ya configurado');
        }
        const fechaLimiteAnterior = filas[0].fecha_limite;
        const montoAnterior = Number(filas[0].monto_descuento);
        await conexion.query(
          'update descuento_inscripcion set fecha_limite = ?, monto_descuento = ? where id_ciclo = ?',
          [fechaLimite, montoDescuento, idCiclo],
        );
        await conexion.query(
          `insert into historial_descuento_inscripcion
            (id_ciclo, id_usuario, fecha_limite_anterior, monto_anterior, fecha_limite_nueva, monto_nuevo, motivo, fecha_modificacion)
            values (?, ?, ?, ?, ?, ?, ?, ?)`,
          [idCiclo, idUsuario, fechaLimiteAnterior, montoAnterior, fechaLimite, montoDescuento, motivo.trim(), fechaModificacion],
        );
      } else {
        await conexion.query(
          'insert into descuento_inscripcion (id_ciclo, fecha_limite, monto_descuento) values (?, ?, ?)',
          [idCiclo, fechaLimite, montoDescuento],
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

  async obtenerHistorial(idCiclo: number): Promise<HistorialDescuentoInscripcion[]> {
    // DATE_FORMAT por el mismo motivo que en precioInscripcion.repository.mysql.ts:
    // evita que mysql2 devuelva un Date de JS que se reinterprete por zona horaria
    // al serializarse. fecha_limite_anterior/nueva son DATE (sin hora), se dejan tal
    // cual porque ya se manejan igual que cualquier otra columna DATE del sistema.
    const query = `SELECT h.id_historial, h.id_ciclo, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.fecha_limite_anterior, h.monto_anterior, h.fecha_limite_nueva, h.monto_nuevo,
      h.motivo,
      DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_descuento_inscripcion h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_ciclo = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
}
