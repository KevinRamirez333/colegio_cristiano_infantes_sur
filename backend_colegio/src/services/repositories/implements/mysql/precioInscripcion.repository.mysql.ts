import { PrecioInscripcionRepository } from '../../precioInscripcion.repository';
import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from '../../domain/precioInscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

export class PrecioInscripcionRepositoryMySQL implements PrecioInscripcionRepository {
  async obtenerPreciosPorCiclo(idCiclo: number): Promise<PrecioInscripcionGrado[]> {
    // estado se devuelve como texto ('activo'/'inactivo'), no como boolean: MySQL no
    // tiene un tipo booleano real (TRUE/FALSE son alias de 1/0), así que mysql2
    // entregaría un CASE WHEN...THEN true/false como número (1/0), no como boolean
    // de JS. Mismo patrón que pagos_inscripciones/ciclo_escolar para evitar ese lío.
    const query = `SELECT pi.id_precio_inscripcion, g.id_grado, g.nombre AS grado, ? AS id_ciclo, pi.monto,
      CASE WHEN pi.id_precio_inscripcion IS NULL THEN NULL WHEN pi.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM grados g
      LEFT JOIN precios_inscripcion pi ON pi.id_grado = g.id_grado AND pi.id_ciclo = ?
      WHERE g.estado = 1
      ORDER BY g.id_grado`;
    const [rows]: any = await connector.query(query, [idCiclo, idCiclo]);
    return rows;
  }

  // No toca `estado` a propósito: editar el monto de un precio desactivado no
  // debe reactivarlo solo, son dos acciones distintas (mismo criterio que
  // guardar datos vs. activar/desactivar en el resto del sistema).
  //
  // Si ya existía una fila para ese grado+ciclo, esto es una EDICIÓN: exige
  // motivo y deja constancia en historial_precio_inscripcion con el monto
  // anterior. Si es la primera vez que se configura, se inserta sin más
  // (no hay "valor anterior" que auditar). fechaModificacion la manda el
  // frontend (fechaHoraLocalAhora()), no la genera la BD.
  async guardarPrecio(
    idGrado: number,
    idCiclo: number,
    monto: number,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        'select id_precio_inscripcion, monto from precios_inscripcion where id_grado = ? and id_ciclo = ? for update',
        [idGrado, idCiclo],
      );

      if (filas.length > 0) {
        if (!motivo?.trim()) {
          throw new Error('Debes indicar el motivo para modificar un precio de inscripción ya existente');
        }
        const idPrecioInscripcion = filas[0].id_precio_inscripcion;
        const montoAnterior = Number(filas[0].monto);
        await conexion.query('update precios_inscripcion set monto = ? where id_precio_inscripcion = ?', [
          monto,
          idPrecioInscripcion,
        ]);
        await conexion.query(
          `insert into historial_precio_inscripcion
            (id_precio_inscripcion, id_usuario, monto_anterior, monto_nuevo, motivo, fecha_modificacion)
            values (?, ?, ?, ?, ?, ?)`,
          [idPrecioInscripcion, idUsuario, montoAnterior, monto, motivo.trim(), fechaModificacion],
        );
      } else {
        await conexion.query('insert into precios_inscripcion (id_grado, id_ciclo, monto) values (?, ?, ?)', [
          idGrado,
          idCiclo,
          monto,
        ]);
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }

  async cambiarEstado(idPrecioInscripcion: number, activo: boolean): Promise<void> {
    const query = 'update precios_inscripcion set estado = ? where id_precio_inscripcion = ?';
    const [result]: any = await connector.query(query, [activo, idPrecioInscripcion]);
    if (result.affectedRows === 0) {
      throw new Error('Precio de inscripción no encontrado');
    }
  }

  async obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]> {
    // DATE_FORMAT en vez de devolver la columna DATETIME tal cual: mysql2 convertiría
    // un DATETIME crudo a un objeto Date de JS, y al serializarlo a JSON se reinterpreta
    // con la zona horaria del servidor (mismo tipo de corrimiento que fechaLocalHoy()
    // evita en el frontend). Así se devuelve el texto exacto que se guardó.
    const query = `SELECT h.id_historial, h.id_precio_inscripcion, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.monto_anterior, h.monto_nuevo, h.motivo,
      DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_precio_inscripcion h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_precio_inscripcion = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idPrecioInscripcion]);
    return rows;
  }
}
