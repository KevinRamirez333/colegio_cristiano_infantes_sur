import { GradoRepository, GradoSelector } from '../../grado.repository';
import { Grado } from '../../domain/grado';
import { LibroDeGrado } from '../../domain/libroDeGrado';
import { MateriaDeGrado } from '../../domain/materiaDeGrado';
import connector from '../../../../common/persistence/persistence.mysql';

export class GradoRepositoryMySQL implements GradoRepository {
  async crearGrado(grado: Grado): Promise<number> {
    const query = 'insert into grados (id_nivel, nombre) values (?, ?)';
    const [result]: any = await connector.query(query, [grado.id_nivel, grado.nombre]);
    return result.insertId;
  }
  async obtenerGrados(): Promise<Grado[]> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      CASE WHEN g.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerGradosSelector(): Promise<GradoSelector[]> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
      WHERE g.estado = 1
      ORDER BY g.nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerGradoPorId(id: number): Promise<Grado | null> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      CASE WHEN g.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
      WHERE g.id_grado = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Grado;
  }
  async obtenerGradoPorNombreYNivel(nombre: string, id_nivel: number): Promise<Grado | null> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      CASE WHEN g.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
      WHERE g.nombre = ? AND g.id_nivel = ?`;
    const [rows]: any = await connector.query(query, [nombre, id_nivel]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Grado;
  }
  async actualizarGrado(id: number, grado: Grado): Promise<void> {
    const query = 'update grados set id_nivel = ?, nombre = ? where id_grado = ?';
    await connector.query(query, [grado.id_nivel, grado.nombre, id]);
  }
  async activarGrado(id: number): Promise<void> {
    const query = 'update grados set estado = 1 where id_grado = ?';
    await connector.query(query, [id]);
  }
  async desactivarGrado(id: number): Promise<void> {
    const query = 'update grados set estado = 0 where id_grado = ?';
    await connector.query(query, [id]);
  }
  async obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]> {
    const query = `SELECT l.id_libro, l.nombre,
      CASE WHEN lg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libro_grado lg
      INNER JOIN libros l ON lg.id_libro = l.id_libro
      WHERE lg.id_grado = ?`;
    const [rows]: any = await connector.query(query, [idGrado]);
    return rows;
  }
  async obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]> {
    const query = `SELECT m.id_materia, m.nombre,
      CASE WHEN mg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materia_grado mg
      INNER JOIN materias m ON mg.id_materia = m.id_materia
      WHERE mg.id_grado = ?`;
    const [rows]: any = await connector.query(query, [idGrado]);
    return rows;
  }
  async asignarMateriaAGrado(idGrado: number, idMateria: number): Promise<void> {
    const query = `insert into materia_grado (id_materia, id_grado) values (?, ?)
      on duplicate key update estado = 1`;
    await connector.query(query, [idMateria, idGrado]);
  }
  async desactivarMateriaDeGrado(idGrado: number, idMateria: number): Promise<void> {
    const query = 'update materia_grado set estado = 0 where id_materia = ? and id_grado = ?';
    await connector.query(query, [idMateria, idGrado]);
  }
}
