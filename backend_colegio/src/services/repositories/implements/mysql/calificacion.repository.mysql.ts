import { CalificacionRepository, NotaParaGuardar } from '../../calificacion.repository';
import { Calificacion } from '../../domain/calificacion';
import connector from '../../../../common/persistence/persistence.mysql';

export class CalificacionRepositoryMySQL implements CalificacionRepository {
  async obtenerNotasDeInscripcion(idInscripcion: number): Promise<Calificacion[]> {
    const query = `SELECT id_calificacion, id_inscripcion, id_materia, bimestre, nota
      FROM calificaciones WHERE id_inscripcion = ?`;
    const [rows]: any = await connector.query(query, [idInscripcion]);
    return rows;
  }
  async guardarNotasEnLote(notas: NotaParaGuardar[]): Promise<void> {
    if (notas.length === 0) {
      return;
    }
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const values = notas.map((n) => [n.id_inscripcion, n.id_materia, n.bimestre, n.nota]);
      const query = `insert into calificaciones (id_inscripcion, id_materia, bimestre, nota) values ?
        on duplicate key update nota = VALUES(nota)`;
      await conexion.query(query, [values]);
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
}
