import { PrecioInscripcionRepository } from '../../precioInscripcion.repository';
import { PrecioInscripcionGrado } from '../../domain/precioInscripcion';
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
  async guardarPrecio(idGrado: number, idCiclo: number, monto: number): Promise<void> {
    const query = `insert into precios_inscripcion (id_grado, id_ciclo, monto) values (?, ?, ?)
      on duplicate key update monto = values(monto)`;
    await connector.query(query, [idGrado, idCiclo, monto]);
  }

  async cambiarEstado(idPrecioInscripcion: number, activo: boolean): Promise<void> {
    const query = 'update precios_inscripcion set estado = ? where id_precio_inscripcion = ?';
    const [result]: any = await connector.query(query, [activo, idPrecioInscripcion]);
    if (result.affectedRows === 0) {
      throw new Error('Precio de inscripción no encontrado');
    }
  }
}
