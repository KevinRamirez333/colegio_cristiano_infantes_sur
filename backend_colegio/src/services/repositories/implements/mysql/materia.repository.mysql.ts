import { FilaMateriaGradoReporte, MateriaRepository, MateriaSelector } from '../../materia.repository';
import { Materia } from '../../domain/materia';
import { GradoDeMateria } from '../../domain/gradoDeMateria';
import connector from '../../../../common/persistence/persistence.mysql';

export class MateriaRepositoryMySQL implements MateriaRepository {
  async crearMateria(materia: Materia): Promise<number> {
    const query = 'insert into materias (nombre) values (?)';
    const [result]: any = await connector.query(query, [materia.nombre]);
    return result.insertId;
  }
  async obtenerMaterias(): Promise<Materia[]> {
    const query = `SELECT id_materia, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materias`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerMateriasSelector(): Promise<MateriaSelector[]> {
    const query = `SELECT id_materia, nombre
      FROM materias
      WHERE estado = 1
      ORDER BY nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerMateriaPorId(id: number): Promise<Materia | null> {
    const query = `SELECT id_materia, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materias WHERE id_materia = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Materia;
  }
  async obtenerMateriaPorNombre(nombre: string): Promise<Materia | null> {
    const query = `SELECT id_materia, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materias WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Materia;
  }
  async actualizarMateria(id: number, materia: Materia): Promise<void> {
    const query = 'update materias set nombre = ? where id_materia = ?';
    await connector.query(query, [materia.nombre, id]);
  }
  async activarMateria(id: number): Promise<void> {
    const query = 'update materias set estado = 1 where id_materia = ?';
    await connector.query(query, [id]);
  }
  async desactivarMateria(id: number): Promise<void> {
    const query = 'update materias set estado = 0 where id_materia = ?';
    await connector.query(query, [id]);
  }
  async obtenerGradosDeMateria(idMateria: number): Promise<GradoDeMateria[]> {
    const query = `SELECT g.id_grado, g.nombre,
      CASE WHEN mg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materia_grado mg
      INNER JOIN grados g ON mg.id_grado = g.id_grado
      WHERE mg.id_materia = ? AND mg.estado = 1 AND g.estado = 1`;
    const [rows]: any = await connector.query(query, [idMateria]);
    return rows;
  }
  async obtenerMateriasParaReporte(idGrado: number | null): Promise<FilaMateriaGradoReporte[]> {
    let query = `SELECT g.id_grado, g.nombre AS grado, n.nombre AS nivel, m.nombre AS materia
      FROM materia_grado mg
      INNER JOIN materias m ON m.id_materia = mg.id_materia
      INNER JOIN grados g ON g.id_grado = mg.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE mg.estado = 1 AND m.estado = 1 AND g.estado = 1`;
    const params: any[] = [];
    if (idGrado) {
      query += ' AND g.id_grado = ?';
      params.push(idGrado);
    }
    query += ' ORDER BY g.nombre, m.nombre';
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
