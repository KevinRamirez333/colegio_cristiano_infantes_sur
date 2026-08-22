import { PrecioInscripcionRepository } from '../../precioInscripcion.repository';
import { PrecioInscripcionGrado } from '../../domain/precioInscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

export class PrecioInscripcionRepositoryMySQL implements PrecioInscripcionRepository {
  async obtenerPreciosPorCiclo(idCiclo: number): Promise<PrecioInscripcionGrado[]> {
    const query = `SELECT g.id_grado, g.nombre AS grado, ? AS id_ciclo, pi.monto
      FROM grados g
      LEFT JOIN precios_inscripcion pi ON pi.id_grado = g.id_grado AND pi.id_ciclo = ?
      WHERE g.estado = 1
      ORDER BY g.id_grado`;
    const [rows]: any = await connector.query(query, [idCiclo, idCiclo]);
    return rows;
  }

  async guardarPrecio(idGrado: number, idCiclo: number, monto: number): Promise<void> {
    const query = `insert into precios_inscripcion (id_grado, id_ciclo, monto) values (?, ?, ?)
      on duplicate key update monto = values(monto)`;
    await connector.query(query, [idGrado, idCiclo, monto]);
  }
}
